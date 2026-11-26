import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/plan/route";
import { planCache } from "@/lib/planCache";
import { resetRateLimits } from "@/lib/rateLimit";
import { ActionPlanSchema } from "@/lib/schemas";

describe("POST /api/plan", () => {
  beforeEach(() => {
    planCache.clear();
    resetRateLimits();
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 415 when Content-Type is not application/json", async () => {
    const req = new Request("http://localhost/api/plan", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "hello",
    });
    const res = await POST(req);
    expect(res.status).toBe(415);
  });

  it("returns 400 on malformed JSON", async () => {
    const req = new Request("http://localhost/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 on invalid input fields", async () => {
    const req = new Request("http://localhost/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "family", city: "X", aqiValue: 220 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 413 when payload exceeds size limit", async () => {
    const req = new Request("http://localhost/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "family",
        city: "New Delhi",
        aqiValue: 300,
        customNotes: "x".repeat(13000),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  it("returns validated simulation plan when GEMINI_API_KEY is absent and serves second call from cache", async () => {
    const payload = {
      mode: "community",
      city: "New Delhi",
      aqiValue: 350,
      communityType: "apartment_rwa",
      communityHouseholds: 40,
      smogTriggers: ["school_traffic", "leaf_burning"],
    };

    const firstRes = await POST(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    );
    expect(firstRes.status).toBe(200);
    const firstJson = await firstRes.json();
    expect(firstJson.source).toBe("simulation");
    expect(firstJson.cached).toBe(false);
    expect(() => ActionPlanSchema.parse(firstJson.plan)).not.toThrow();

    const secondRes = await POST(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    );
    const secondJson = await secondRes.json();
    expect(secondJson.cached).toBe(true);
  });

  it("uses live Gemini API when GEMINI_API_KEY is set and validates output", async () => {
    process.env.GEMINI_API_KEY = "test-key";

    const mockPlan = {
      headline: "New Delhi Winter Smog Plan (AQI 300)",
      riskSummary: "High winter particulate concentration due to evening temperature inversion.",
      airQualityWindow: {
        bestOutdoorWindow: "1:00 PM - 3:30 PM",
        avoidWindow: "6:00 AM - 10:00 AM",
        inversionNote: "Cold morning air traps exhaust plumes close to street level.",
      },
      dailyRoutine: [
        {
          timeBlock: "Morning",
          title: "Indoor Workout",
          action: "Keep windows closed and exercise indoors.",
          impactWhy: "Cuts inhaled PM2.5 during peak morning inversion.",
          modeTag: "family",
        },
        {
          timeBlock: "Midday",
          title: "Consolidated Errands",
          action: "Combine grocery and pharmacy stops into one trip.",
          impactWhy: "Reduces cold-start tailpipe emissions.",
          modeTag: "shared",
        },
        {
          timeBlock: "Evening",
          title: "Carpool Return",
          action: "Share rides with two neighbors.",
          impactWhy: "Lowers daily commute emissions noticeably.",
          modeTag: "community",
        },
      ],
      indoorHacks: [
        {
          title: "Draft Sealing",
          effortLevel: "Free (5 min)",
          steps: "Seal window gaps with weatherstripping.",
          pm25Effect: "Limits outdoor smog infiltration.",
        },
        {
          title: "Kitchen Exhaust",
          effortLevel: "Free (5 min)",
          steps: "Cover pots and run exhaust fan while cooking.",
          pm25Effect: "Prevents indoor particulate buildup.",
        },
        {
          title: "DIY Box Fan Filter",
          effortLevel: "Low-Cost DIY",
          steps: "Attach a MERV-13 filter to a box fan.",
          pm25Effect: "Continuously scrubs fine particulates indoors.",
        },
      ],
      sustainableAlternatives: [
        {
          currentHabit: "Solo car commute",
          suggestedSwap: "Metro + neighbor carpool",
          feasibilityTip: "Start 3 days a week.",
          directImpact: "Avoids 6 solo trips weekly.",
        },
        {
          currentHabit: "Dry sweeping",
          suggestedSwap: "Damp microfiber mopping",
          feasibilityTip: "Mop before bedtime.",
          directImpact: "Stops settled PM2.5 from re-entering indoor air.",
        },
        {
          currentHabit: "Ad-hoc deliveries",
          suggestedSwap: "Midday consolidated pickup",
          feasibilityTip: "Align with neighbors.",
          directImpact: "Cuts local van idling.",
        },
      ],
      communityBridge: {
        actionTitle: "Society Clean Air Pact",
        neighborPitch: "Let us coordinate school carpools and ban evening leaf burning.",
        sharedSteps: ["No gate idling", "Shared carpool sheet"],
      },
      safetyNotice: "Keep inhalers ready for sensitive members during severe haze.",
      disclaimer:
        "Informational guidance only; not medical, environmental, emergency, or legal advice.",
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(mockPlan) }] } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const res = await POST(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "family", city: "New Delhi", aqiValue: 300 }),
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("gemini");
    expect(json.plan.headline).toContain("New Delhi");
  });
});
