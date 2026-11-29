import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/aqi/route";
import { GET as healthGET } from "@/app/api/health/route";
import { generateActionPlan } from "@/lib/geminiClient";
import { calculateImpactMetrics } from "@/lib/impactCalculator";
import { planCache } from "@/lib/planCache";
import { buildGeminiPrompt } from "@/lib/promptBuilder";
import { resetRateLimits } from "@/lib/rateLimit";
import type { PlanRequest } from "@/lib/schemas";

const SAMPLE_REQUEST: PlanRequest = {
  mode: "family",
  city: "Chennai",
  aqiValue: 140,
  inversionPattern: "morning_evening_peak",
  householdSize: 3,
  vulnerableGroups: ["children"],
  commuteMode: "solo_car",
  dailyCommuteKm: 18,
  energySource: "gas_stove",
  ventilation: "standard_sealed",
  communityType: "apartment_rwa",
  communityHouseholds: 25,
  smogTriggers: ["school_traffic"],
  customNotes: "Morning school run",
};

describe("GET /api/aqi", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 400 when city query is missing or too short", async () => {
    const res = await GET(new Request("http://localhost/api/aqi?city=a"));
    expect(res.status).toBe(400);
  });

  it("returns 502 when a selected place cannot be resolved", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );

    const res = await GET(new Request("http://localhost/api/aqi?city=NoSuchPlaceXYZ&id=123"));
    expect(res.status).toBe(502);
  });

  it("returns 200 with resolvedName, usAqi, pm25, and severity band on valid lookup", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            name: "Chennai", country: "India", latitude: 13.08, longitude: 80.27,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: { time: new Date().toISOString(), us_aqi: 94.6, pm2_5: 28.4, pm10: 46.1 },
          }),
          { status: 200 },
        ),
      );

    const res = await GET(new Request("http://localhost/api/aqi?city=Chennai%2C%20India&id=1264527"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.resolvedName).toBe("Chennai, India");
    expect(json.usAqi).toBe(95);
    expect(json.pm25).toBe(28.4);
    expect(json.severity.band).toBe("moderate");
  });

  it("returns 502 gracefully when upstream air-quality API fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Network down"));
    const res = await GET(new Request("http://localhost/api/aqi?city=Chennai%2C%20India&id=1264527"));
    expect(res.status).toBe(502);
  });
});

describe("Prompt Grounding, Cache Bounds & Gemini Fallback Resilience", () => {
  beforeEach(() => {
    planCache.clear();
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds delimited prompt embedding both USER_CONTEXT and SCENARIO_ESTIMATES", () => {
    const metrics = calculateImpactMetrics(SAMPLE_REQUEST);
    const prompt = buildGeminiPrompt(SAMPLE_REQUEST, metrics);

    expect(prompt).toContain("<USER_CONTEXT>");
    expect(prompt).toContain("</USER_CONTEXT>");
    expect(prompt).toContain("<SCENARIO_ESTIMATES>");
    expect(prompt).toContain("</SCENARIO_ESTIMATES>");
    expect(prompt).toContain("Chennai");
    expect(prompt).toContain(String(metrics.monthlyCo2SavedKg));
  });

  it("falls back safely to grounded simulation if Gemini returns malformed JSON or HTTP 500", async () => {
    process.env.GEMINI_API_KEY = "mock-key";
    const metrics = calculateImpactMetrics(SAMPLE_REQUEST);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("upstream error", { status: 500 }),
    );
    const resultOn500 = await generateActionPlan(SAMPLE_REQUEST, metrics);
    expect(resultOn500.source).toBe("simulation");
    expect(resultOn500.fallbackReason).toContain("500");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "{not valid json" }] } }],
        }),
        { status: 200 },
      ),
    );
    const resultOnBadJson = await generateActionPlan(
      { ...SAMPLE_REQUEST, city: "Madurai" },
      metrics,
    );
    expect(resultOnBadJson.source).toBe("simulation");
    expect(resultOnBadJson.plan.headline).toContain("Madurai");
  });

  it("expires cached entries after TTL", async () => {
    vi.useFakeTimers();
    const metrics = calculateImpactMetrics(SAMPLE_REQUEST);
    const first = await generateActionPlan(SAMPLE_REQUEST, metrics, { preferSimulation: true });
    expect(first.cached).toBe(false);

    const second = await generateActionPlan(SAMPLE_REQUEST, metrics, { preferSimulation: true });
    expect(second.cached).toBe(true);

    vi.advanceTimersByTime(11 * 60 * 1000);
    const third = await generateActionPlan(SAMPLE_REQUEST, metrics, { preferSimulation: true });
    expect(third.cached).toBe(false);
    vi.useRealTimers();
  });

  it("sends Gemini API key in x-goog-api-key header (never in URL query string)", async () => {
    process.env.GEMINI_API_KEY = "super-secret-token";
    const metrics = calculateImpactMetrics(SAMPLE_REQUEST);
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("error", { status: 503 }));

    const res = await generateActionPlan({ ...SAMPLE_REQUEST, city: "Trichy" }, metrics);
    expect(res.source).toBe("simulation");
    expect(res.fallbackReason).not.toContain("super-secret-token");

    const [calledUrl, calledInit] = fetchSpy.mock.calls[0] ?? [];
    expect(String(calledUrl)).not.toContain("super-secret-token");
    expect(String(calledUrl)).not.toContain("?key=");
    const headers = calledInit?.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("super-secret-token");
  });

  it("normalizes models/ prefix and automatically falls back to next active model on 404", async () => {
    process.env.GEMINI_API_KEY = "mock-key";
    process.env.GEMINI_MODEL = "models/retired-model";
    const metrics = calculateImpactMetrics(SAMPLE_REQUEST);

    const validPlan = {
      headline: "Visakhapatnam Winter Air Plan (AQI 122)",
      riskSummary: "Moderate coastal winter haze.",
      airQualityWindow: {
        bestOutdoorWindow: "11:30 AM - 3:30 PM",
        avoidWindow: "6:30 AM - 9:00 AM",
        inversionNote: "Cooler morning air traps traffic exhaust.",
      },
      dailyRoutine: [
        {
          timeBlock: "Morning",
          title: "Close Road-Facing Windows",
          action: "Keep windows closed during rush hour.",
          impactWhy: "Cuts traffic PM2.5 entry.",
          modeTag: "family",
        },
        {
          timeBlock: "Midday",
          title: "Errand Loop",
          action: "Batch trips at noon.",
          impactWhy: "Reduces cold starts.",
          modeTag: "shared",
        },
        {
          timeBlock: "Evening",
          title: "Exhaust Cooking",
          action: "Use kitchen exhaust.",
          impactWhy: "Prevents indoor buildup.",
          modeTag: "family",
        },
      ],
      indoorHacks: [
        {
          title: "Door Sweep",
          effortLevel: "Free (5 min)",
          steps: "Seal bottom gap.",
          pm25Effect: "Blocks dust.",
        },
        {
          title: "Covered Cooking",
          effortLevel: "Free (5 min)",
          steps: "Cover pots.",
          pm25Effect: "Cuts fumes.",
        },
        {
          title: "DIY Box Fan",
          effortLevel: "Low-Cost DIY",
          steps: "Attach MERV-13 filter.",
          pm25Effect: "Filters fine particles.",
        },
      ],
      sustainableAlternatives: [
        {
          currentHabit: "Solo car",
          suggestedSwap: "Carpool",
          feasibilityTip: "Share with coworkers.",
          directImpact: "Saves emissions.",
        },
        {
          currentHabit: "Dry sweeping",
          suggestedSwap: "Damp mop",
          feasibilityTip: "Mop evenings.",
          directImpact: "Avoids dust resuspension.",
        },
        {
          currentHabit: "Ad-hoc errands",
          suggestedSwap: "Batch errands",
          feasibilityTip: "Combine stops.",
          directImpact: "Cuts fuel use.",
        },
      ],
      communityBridge: {
        actionTitle: "Vizag Clean Air Pact",
        neighborPitch: "Share school commutes.",
        sharedSteps: ["No idling", "Carpool sheet"],
      },
      safetyNotice: "Monitor sensitive groups.",
      disclaimer: "Informational only.",
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify(validPlan) }] } }],
          }),
          { status: 200 },
        ),
      );

    const res = await generateActionPlan({ ...SAMPLE_REQUEST, city: "Visakhapatnam" }, metrics);
    expect(res.source).toBe("gemini");
    expect(res.model).toBe("gemini-3.5-flash-lite");
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain("/models/retired-model:generateContent");
    expect(String(fetchSpy.mock.calls[1]?.[0])).toContain(
      "/models/gemini-3.5-flash-lite:generateContent",
    );
    delete process.env.GEMINI_MODEL;
  });
});

describe("Deployment Health & Rate Limiting", () => {
  beforeEach(() => {
    resetRateLimits();
    delete process.env.GEMINI_API_KEY;
  });

  it("GET /api/health reports service ok and boolean aiConfigured without leaking secrets", async () => {
    process.env.GEMINI_API_KEY = "hidden-key";
    const res = await healthGET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.aiConfigured).toBe(true);
    expect(JSON.stringify(body)).not.toContain("hidden-key");
  });

  it("enforces rate limits on /api/aqi with 429 and Retry-After", async () => {
    for (let i = 0; i < 40; i++) {
      await GET(
        new Request("http://localhost/api/aqi?city=a", {
          headers: { "x-forwarded-for": "198.51.100.10" },
        }),
      );
    }
    const blocked = await GET(
      new Request("http://localhost/api/aqi?city=a", {
        headers: { "x-forwarded-for": "198.51.100.10" },
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });
});
