import { z } from "zod";
import type { CommuteMode, PlanRequest } from "./schemas";
// Illustrative scenario coefficients, not measured or country-specific factors.
// See docs/METHODOLOGY.md. No health or indoor concentration reduction is inferred.
export const COMMUTE_FACTORS: Record<CommuteMode, number> = {
    solo_car: 0.19, two_wheeler: 0.08, carpool: 0.075,
    public_transit: 0.045, walk_cycle: 0, work_from_home: 0,
};
export const COMMUTE_LABELS: Record<CommuteMode, string> = {
    solo_car: "solo car", two_wheeler: "motorbike / scooter", carpool: "shared carpool",
    public_transit: "public transport", walk_cycle: "walking / cycling", work_from_home: "working from home",
};
export const ImpactMetricsSchema = z.object({
    dailyCo2SavedKg: z.number().finite().nonnegative(),
    monthlyCo2SavedKg: z.number().finite().nonnegative(),
    weeklyCo2SavedKg: z.number().finite().nonnegative(),
    soloTripsAvoidedPerWeek: z.number().int().nonnegative(),
    baselineWeeklyKg: z.number().finite().nonnegative(),
    plannedWeeklyKg: z.number().finite().nonnegative(),
    methodologyNote: z.string().min(10),
});
export type HouseholdImpactMetrics = z.infer<typeof ImpactMetricsSchema>;
const round = (value: number) => Number(value.toFixed(2));
export function calculateImpactMetrics(input: PlanRequest): HouseholdImpactMetrics {
    const baselineFactor = COMMUTE_FACTORS[input.commuteMode];
    const targetFactor = COMMUTE_FACTORS[input.targetCommuteMode ?? "public_transit"];
    const distance = input.commuteMode === "work_from_home" ? 0 : input.dailyCommuteKm;
    // A higher-emission alternative produces no claimed saving; the comparison still shows its cost.
    const days = input.swapDaysPerWeek ?? 3;
    const baselineWeeklyKg = baselineFactor * distance * 5;
    const plannedWeeklyKg = distance * (baselineFactor * (5 - days) + targetFactor * days);
    const weeklySavings = Math.max(0, baselineWeeklyKg - plannedWeeklyKg);
    const avoidsSolo = ["solo_car", "two_wheeler"].includes(input.commuteMode)
        && !["solo_car", "two_wheeler"].includes(input.targetCommuteMode ?? "public_transit");
    return {
        dailyCo2SavedKg: round(weeklySavings / 7),
        weeklyCo2SavedKg: round(weeklySavings),
        monthlyCo2SavedKg: round(weeklySavings * 52 / 12),
        soloTripsAvoidedPerWeek: avoidsSolo && distance > 0 ? days * 2 : 0,
        baselineWeeklyKg: round(baselineWeeklyKg), plannedWeeklyKg: round(plannedWeeklyKg),
        methodologyNote: `Illustrative commute scenario: ${distance} km round trip, 5 commute days/week, ${days} replacement days. Factors ${baselineFactor} → ${targetFactor} kg CO2e/passenger-km; month = 52/12 weeks. Assumes the selected alternative is available. Excludes home energy, vehicle manufacture and health effects.`,
    };
}
export interface ImpactCategoryComparison {
    category: string;
    baselineScore: number;
    optimizedScore: number;
    unit: string;
}
export function computeImpactBreakdown(input: PlanRequest): ImpactCategoryComparison[] {
    const metrics = calculateImpactMetrics(input);
    return [{ category: "Weekly commute CO2e", baselineScore: metrics.baselineWeeklyKg,
            optimizedScore: metrics.plannedWeeklyKg, unit: "kg/week" }];
}
export function projectCommunityRipple(perHousehold: HouseholdImpactMetrics, households: number) {
    const count = Number.isFinite(households) ? Math.max(1, Math.min(500, Math.round(households))) : 1;
    return { households: count, monthlyCo2SavedKg: round(perHousehold.monthlyCo2SavedKg * count),
        weeklySoloTripsRemoved: perHousehold.soloTripsAvoidedPerWeek * count };
}
