import type { PlanRequest } from "./schemas";
export const DEFAULT_FORM: PlanRequest = {
  mode: "family", city: "", aqiValue: 0, aqiSource: "modelled",
  inversionPattern: "morning_evening_peak", householdSize: 4, vulnerableGroups: [],
  commuteMode: "solo_car", dailyCommuteKm: 20, targetCommuteMode: "public_transit", swapDaysPerWeek: 3,
  energySource: "gas_stove", ventilation: "standard_sealed", budget: "free",
  communityType: "apartment_rwa", communityHouseholds: 25, smogTriggers: [], customNotes: "",
};
export type StudioViewId = "setup" | "routine" | "indoor" | "impact" | "community";
export const VIEW_LABELS: Record<StudioViewId, string> = { setup: "Your household", routine: "Today's plan", indoor: "Indoor air", impact: "Your impact", community: "Community" };
