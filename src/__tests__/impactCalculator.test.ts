import { describe, expect, it } from "vitest";
import {
  calculateImpactMetrics,
  computeImpactBreakdown,
  projectCommunityRipple,
} from "@/lib/impactCalculator";
import type { PlanRequest } from "@/lib/schemas";

const BASE_FAMILY_INPUT: PlanRequest = {
  mode: "family",
  city: "Delhi NCR",
  aqiValue: 340,
  inversionPattern: "morning_evening_peak",
  householdSize: 4,
  vulnerableGroups: ["children", "seniors"],
  commuteMode: "solo_car",
  dailyCommuteKm: 20,
  energySource: "gas_stove",
  ventilation: "leaky_windows",
  communityType: "apartment_rwa",
  communityHouseholds: 25,
  smogTriggers: ["school_traffic"],
  customNotes: "",
};

describe("impactCalculator", () => {
  it("computes higher CO2 savings for solo car + biomass compared to walk/cycle + electric", () => {
    const highEmission = calculateImpactMetrics({
      ...BASE_FAMILY_INPUT,
      commuteMode: "solo_car",
      energySource: "biomass_wood",
    });

    const lowEmission = calculateImpactMetrics({
      ...BASE_FAMILY_INPUT,
      commuteMode: "walk_cycle",
      energySource: "electric_induction",
    });

    expect(highEmission.dailyCo2SavedKg).toBeGreaterThan(lowEmission.dailyCo2SavedKg);
    expect(highEmission.monthlyCo2SavedKg).toBeCloseTo(highEmission.dailyCo2SavedKg * 30, 0);
    expect(highEmission.soloTripsAvoidedPerWeek).toBe(6);
  });

  it("caps indoor exposure drop at 58% even under severe AQI", () => {
    const metrics = calculateImpactMetrics({
      ...BASE_FAMILY_INPUT,
      aqiValue: 480,
      ventilation: "leaky_windows",
    });

    expect(metrics.indoorExposureDropPct).toBeLessThanOrEqual(58);
    expect(metrics.indoorExposureDropPct).toBeGreaterThan(30);
  });

  it("scales household metrics cleanly for community ripple projections", () => {
    const perHousehold = calculateImpactMetrics(BASE_FAMILY_INPUT);
    const ripple = projectCommunityRipple(perHousehold, 40);

    expect(ripple.households).toBe(40);
    expect(ripple.monthlyCo2SavedKg).toBeCloseTo(perHousehold.monthlyCo2SavedKg * 40, 0);
    expect(ripple.weeklySoloTripsRemoved).toBe(perHousehold.soloTripsAvoidedPerWeek * 40);
    expect(ripple.cleanAirSanctuaryPeople).toBe(140);
    expect(ripple.equivalentTreesMonth).toBeGreaterThan(10);
  });

  it("computes baseline vs optimized category comparison items", () => {
    const items = computeImpactBreakdown(BASE_FAMILY_INPUT);
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.optimizedScore).toBeLessThanOrEqual(item.baselineScore);
    }
  });
});
