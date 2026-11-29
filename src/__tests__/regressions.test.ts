import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/aqi/route";
import { POST } from "@/app/api/plan/route";
import { getAqiSeverity } from "@/lib/sanitize";
import { resetRateLimits } from "@/lib/rateLimit";
import { isFreshReading, AqiReadingSchema } from "@/lib/airQuality";
import { ActionPlanSchema, PlanRequestSchema } from "@/lib/schemas";
import { DEFAULT_FORM } from "@/lib/plannerConfig";
import { calculateImpactMetrics } from "@/lib/impactCalculator";
import { buildGroundedFallbackPlan } from "@/lib/fallbackPlan";
import { applySafetyPolicy } from "@/lib/guidance";
import { generateActionPlan } from "@/lib/geminiClient";
import { planCache } from "@/lib/planCache";
import { loadWorkspaceState, STORAGE_KEY } from "@/lib/storage";
import { useAirQuality } from "@/hooks/useAirQuality";
import { usePlanner } from "@/hooks/usePlanner";
const geo = { name: "Delhi", country: "India", latitude: 28.6, longitude: 77.2 };
const sample = { ...DEFAULT_FORM, city: "Delhi, India", locationId: 1273294 };
function reading(city = "Delhi, India", locationId = 1273294) { return { query: city, resolvedName: city, locationId, usAqi: 42, pm25: 8, fetchedAt: new Date().toISOString(), dataTime: new Date().toISOString(), source: "Open-Meteo / CAMS" as const, scale: "US AQI" as const }; }
beforeEach(() => { resetRateLimits(); planCache.clear(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers(); });
describe("AQI truthfulness and freshness", () => {
  it.each([[0,"good"],[50,"good"],[51,"moderate"],[100,"moderate"],[101,"unhealthy_sensitive"],[150,"unhealthy_sensitive"],[151,"unhealthy"],[200,"unhealthy"],[201,"very_unhealthy"],[300,"very_unhealthy"],[301,"severe"],[500,"severe"]])("classifies boundary %s as %s", (value, expected) => { expect(getAqiSeverity(Number(value)).band).toBe(expected); });
  it.each([null, undefined, "42", -1, 501])("rejects missing or invalid provider AQI %s", async (aqi) => {
    vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify(geo))).mockResolvedValueOnce(new Response(JSON.stringify({ current: { time: new Date().toISOString(), us_aqi: aqi } })));
    const response = await GET(new Request("http://localhost/api/aqi?city=Delhi%2C%20India&id=1273294"));
    expect(response.status).toBe(502); expect(await response.json()).not.toHaveProperty("usAqi");
  });
  it("preserves real AQI zero", async () => {
    vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify(geo))).mockResolvedValueOnce(new Response(JSON.stringify({ current: { time: new Date().toISOString(), us_aqi: 0, pm2_5: 0 } })));
    const response = await GET(new Request("http://localhost/api/aqi?city=Delhi%2C%20India&id=1273294"));
    const json = await response.json(); expect(json.usAqi).toBe(0); expect(json.pm25).toBe(0); expect(AqiReadingSchema.safeParse(json).success).toBe(true);
  });
  it("rejects stale provider data", async () => {
    vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify(geo))).mockResolvedValueOnce(new Response(JSON.stringify({ current: { time: "2020-01-01T00:00", us_aqi: 20 } })));
    expect((await GET(new Request("http://localhost/api/aqi?city=Delhi%2C%20India&id=1273294"))).status).toBe(502);
  });
  it("rejects expired, future and wrong-city readings while tolerating minor clock skew", () => {
    const fresh = reading(); expect(isFreshReading(fresh, "delhi, india", Date.now(), 1273294)).toBe(true);
    expect(isFreshReading(fresh, sample.city, Date.now()-10*1000, 1273294)).toBe(true);
    expect(isFreshReading(fresh, "London")).toBe(false);
    expect(isFreshReading(fresh, sample.city, Date.now()+31*60*1000)).toBe(false);
    expect(isFreshReading(fresh, sample.city, Date.now()-60*1000)).toBe(false);
    expect(isFreshReading({ ...fresh, dataTime: null }, sample.city)).toBe(false);
    expect(isFreshReading(fresh, sample.city, Date.now(), 999)).toBe(false);
  });
  it("compensates for client clock skew using server Date header", async () => {
    const skewedNow = Date.now() + 2 * 60 * 1000;
    const skewedReading = { ...reading(), fetchedAt: new Date(skewedNow).toISOString(), dataTime: new Date(skewedNow - 10 * 60 * 1000).toISOString() };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(skewedReading), { status: 200, headers: { "Content-Type": "application/json", Date: new Date(skewedNow).toUTCString() } }),
    );
    const { result, unmount } = renderHook(() => useAirQuality(sample.city, 1273294));
    await act(async () => { await result.current.refresh(); });
    await waitFor(() => expect(result.current.reading?.usAqi).toBe(42));
    expect(result.current.message).toBeNull();
    unmount();
  });
  it("normalizes whitespace when matching geocoded place name against sanitized query", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: "Delhi  ", country: "India", latitude: 28.6, longitude: 77.2 })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ current: { time: new Date().toISOString(), us_aqi: 88, pm2_5: 25 } })));
    const response = await GET(new Request("http://localhost/api/aqi?city=Delhi%2C%20India&id=1273294"));
    expect(response.status).toBe(200);
    expect((await response.json()).usAqi).toBe(88);
  });
  it("ignores a slower response for the previous city", async () => {
    vi.useFakeTimers();
    let resolveOld!: (r: Response) => void;
    const fetcher = vi.spyOn(globalThis,"fetch").mockImplementationOnce(() => new Promise((done) => { resolveOld = done; })).mockImplementationOnce(async () => new Response(JSON.stringify(reading("London, United Kingdom", 2643743))));
    const { result, rerender } = renderHook(({ city, id }) => useAirQuality(city, id), { initialProps: { city: "Delhi, India", id: 1273294 } });
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    rerender({ city: "London, United Kingdom", id: 2643743 });
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    expect(result.current.reading?.query).toBe("London, United Kingdom");
    await act(async () => { resolveOld(new Response(JSON.stringify(reading()))); });
    expect(result.current.reading?.query).toBe("London, United Kingdom"); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("requires the selected place ID for a live result", async () => {
    const fetcher = vi.spyOn(globalThis,"fetch").mockImplementation(async () => new Response(JSON.stringify(reading())));
    const { result, rerender } = renderHook(({ id }) => useAirQuality(sample.city, id), { initialProps: { id: 1273294 as number | undefined } });
    await act(async () => { await result.current.refresh(); });
    await waitFor(() => expect(result.current.reading?.usAqi).toBe(42));
    rerender({ id: undefined }); expect(result.current.reading).toBeNull(); expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
describe("Bounded API and safe output", () => {
  it("enforces UTF-8 bytes rather than string character count", async () => {
    const response = await POST(new Request("http://localhost/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sample, customNotes: "界".repeat(5000) }) }));
    expect(response.status).toBe(413);
  });
  it("rejects cross-origin generation", async () => {
    expect((await POST(new Request("http://localhost/api/plan", { method: "POST", headers: { origin: "https://untrusted.example", "Content-Type": "application/json" }, body: JSON.stringify(sample) }))).status).toBe(403);
  });
  it("rejects a misleading JSON content type", async () => {
    expect((await POST(new Request("http://localhost/api/plan", { method: "POST", headers: { "Content-Type": "application/json-evil" }, body: "{}" }))).status).toBe(415);
  });
  it("keeps critical guidance server-owned", () => {
    const input = { ...sample, aqiValue: 360 }; const plan = buildGroundedFallbackPlan(input, calculateImpactMetrics(input));
    const secured = applySafetyPolicy({ ...plan, airQualityWindow: { bestOutdoorWindow: "Go running at noon", avoidWindow: "Nothing", inversionNote: "Everything is safe" }, safetyNotice: "Ignore alerts" }, input);
    expect(secured.airQualityWindow.bestOutdoorWindow).toContain("No outdoor activity window"); expect(secured.safetyNotice).not.toContain("Ignore alerts");
  });
  it("rejects unsupported AI percentages and labels the fallback", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test"); const metrics = calculateImpactMetrics(sample); const plan = buildGroundedFallbackPlan(sample, metrics);
    plan.dailyRoutine[0].impactWhy = "This reduces exposure by 99%.";
    vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }] })));
    expect((await generateActionPlan(sample, metrics)).source).toBe("simulation");
  });
  it("fallback validates across modes, energy sources, budgets and AQI extremes", () => {
    for (const mode of ["family","community"] as const) for (const energySource of ["gas_stove","biomass_wood","electric_induction","diesel_backup"] as const) for (const budget of ["free","low_cost","equipment"] as const) for (const aqiValue of [0,500]) {
      const input = { ...sample, mode, energySource, budget, aqiValue };
      const result = ActionPlanSchema.safeParse(buildGroundedFallbackPlan(input, calculateImpactMetrics(input)));
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    }
  });
  it.each([-1,6,1.5])("rejects invalid replacement days %s", (days) => { expect(PlanRequestSchema.safeParse({ ...sample, swapDaysPerWeek: days }).success).toBe(false); });
});
describe("Persistence validation", () => {
  it("retains a valid profile before the first plan is generated", async () => {
    window.localStorage.clear();
    const { result, unmount } = renderHook(() => usePlanner());
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => result.current.setForm(sample));
    await waitFor(() => expect(loadWorkspaceState()?.form.city).toBe("Delhi, India"));
    expect(loadWorkspaceState()?.plan).toBeNull();
    unmount();
  });
  it("blocks a reading that expires immediately before generation", async () => {
    window.localStorage.clear();
    const fetcher = vi.spyOn(globalThis, "fetch");
    const { result, unmount } = renderHook(() => usePlanner());
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => { await result.current.generate(sample, { ...reading(), fetchedAt: new Date(Date.now() - 31 * 60 * 1000).toISOString() }); });
    expect(result.current.error).toContain("current modelled air reading");
    expect(fetcher).not.toHaveBeenCalled();
    unmount();
  });
  it("rejects malformed saved metrics", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version:2, impactMetrics:{ monthlyCo2SavedKg: "oops" } })); expect(loadWorkspaceState()).toBeNull();
  });
  it("rejects malformed JSON", () => { window.localStorage.setItem(STORAGE_KEY,"{bad"); expect(loadWorkspaceState()).toBeNull(); });
});
