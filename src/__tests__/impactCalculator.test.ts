import { describe, expect, it } from "vitest";
import { calculateImpactMetrics, computeImpactBreakdown, projectCommunityRipple, COMMUTE_FACTORS } from "@/lib/impactCalculator";
import { DEFAULT_FORM } from "@/lib/plannerConfig";
import type { CommuteMode } from "@/lib/schemas";
describe("Commute scenario arithmetic", () => {
  it("matches a hand-calculated car-to-transit scenario", () => {
    const value = calculateImpactMetrics({ ...DEFAULT_FORM, dailyCommuteKm: 20, swapDaysPerWeek: 3 });
    // 20 km * (0.19 - 0.045) * 3 = 8.7 kg/week; 8.7 * 52/12 = 37.7 kg/month.
    expect(value.weeklyCo2SavedKg).toBe(8.7);
    expect(value.monthlyCo2SavedKg).toBe(37.7);
    expect(value.baselineWeeklyKg).toBe(19);
    expect(value.plannedWeeklyKg).toBe(10.3);
    expect(value.soloTripsAvoidedPerWeek).toBe(6);
  });
  it.each(["work_from_home", "walk_cycle", "public_transit", "carpool"] as CommuteMode[])("does not invent avoided solo trips for %s", (commuteMode) => {
    expect(calculateImpactMetrics({ ...DEFAULT_FORM, commuteMode }).soloTripsAvoidedPerWeek).toBe(0);
  });
  it.each([0, 1, 2, 3, 4, 5])("handles %i replacement days", (days) => {
    const metrics = calculateImpactMetrics({ ...DEFAULT_FORM, swapDaysPerWeek: days });
    expect(metrics.soloTripsAvoidedPerWeek).toBe(2 * days);
    expect(metrics.weeklyCo2SavedKg).toBeCloseTo(2.9 * days, 2);
  });
  it("zero distance means zero commute savings and trips", () => {
    const metrics = calculateImpactMetrics({ ...DEFAULT_FORM, dailyCommuteKm: 0 });
    expect(metrics.monthlyCo2SavedKg).toBe(0); expect(metrics.soloTripsAvoidedPerWeek).toBe(0);
  });
  it("same-mode replacement creates no saving", () => {
    expect(calculateImpactMetrics({ ...DEFAULT_FORM, targetCommuteMode: "solo_car" }).monthlyCo2SavedKg).toBe(0);
  });
  it("shows increased emissions instead of inventing savings for a worse alternative", () => {
    const input = { ...DEFAULT_FORM, commuteMode: "walk_cycle" as const, targetCommuteMode: "solo_car" as const };
    expect(calculateImpactMetrics(input).monthlyCo2SavedKg).toBe(0);
    const [chart] = computeImpactBreakdown(input);
    expect(chart.optimizedScore).toBeGreaterThan(chart.baselineScore);
  });
  it("never infers an indoor PM2.5 index or percentage from AQI", () => {
    const input = { ...DEFAULT_FORM, aqiValue: 10 };
    expect(JSON.stringify(calculateImpactMetrics(input))).not.toContain("indoorExposure");
    expect(computeImpactBreakdown(input).map((item) => item.category)).toEqual(["Weekly commute CO2e"]);
  });
  it("validates all transport combinations over boundary distances", () => {
    for (const commuteMode of Object.keys(COMMUTE_FACTORS) as CommuteMode[]) for (const targetCommuteMode of Object.keys(COMMUTE_FACTORS) as CommuteMode[]) for (const dailyCommuteKm of [0, 1, 150]) {
      const value = calculateImpactMetrics({ ...DEFAULT_FORM, commuteMode, targetCommuteMode, dailyCommuteKm });
      expect(value.weeklyCo2SavedKg).toBeGreaterThanOrEqual(0);
      expect(value.weeklyCo2SavedKg).toBeLessThanOrEqual(value.baselineWeeklyKg + .01);
      expect(value.plannedWeeklyKg).toBeGreaterThanOrEqual(0);
    }
  });
  it.each([1, 25, 200, 500])("scales %i identical households consistently", (households) => {
    const metrics = calculateImpactMetrics(DEFAULT_FORM); const ripple = projectCommunityRipple(metrics, households);
    expect(ripple.monthlyCo2SavedKg).toBeCloseTo(metrics.monthlyCo2SavedKg * households, 2);
    expect(ripple.weeklySoloTripsRemoved).toBe(6 * households);
  });
  it.each([NaN, Infinity, -1, 1000])("bounds invalid community count %s", (count) => {
    const result = projectCommunityRipple(calculateImpactMetrics(DEFAULT_FORM), count);
    expect(result.households).toBeGreaterThanOrEqual(1); expect(result.households).toBeLessThanOrEqual(500);
  });
});
