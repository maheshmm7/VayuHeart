import type { PlanRequest, ActionPlan } from "./schemas";
import { getAqiSeverity } from "./sanitize";
export const GUIDANCE_SOURCES = [
  { title: "US AQI categories — AirNow", url: "https://www.airnow.gov/aqi/aqi-basics/" },
  { title: "Indoor filtration — US EPA", url: "https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home" },
  { title: "Modelled air data — Open-Meteo / CAMS", url: "https://open-meteo.com/en/docs/air-quality-api" },
];
export const VAYUHEARTH_DISCLAIMER = "General environmental information, not a substitute for medical care, emergency services or official local air-quality advice. Scenario savings are estimates, not measured outcomes.";
export function safetyFields(input: PlanRequest): Pick<ActionPlan, "airQualityWindow" | "safetyNotice" | "disclaimer"> {
  return {
    airQualityWindow: {
      bestOutdoorWindow: input.aqiValue > 300 ? "No outdoor activity window recommended at this AQI." : "No hourly forecast available. Check local updates before going out.",
      avoidWindow: getAqiSeverity(input.aqiValue).advisory,
      inversionNote: "Winter inversions can trap pollution, but midday is not automatically cleaner. This app does not measure inversion conditions or predict safe hours. Ventilate only when outdoor air is cleaner; retain required combustion ventilation.",
    },
    safetyNotice: `${getAqiSeverity(input.aqiValue).advisory} ${input.vulnerableGroups.length ? "Take extra care with children, older people and existing respiratory conditions. " : ""}Seek urgent local medical help for severe breathing difficulty or chest pain.`,
    disclaimer: VAYUHEARTH_DISCLAIMER,
  };
}
/** Server-owned critical guidance cannot be replaced by model text. */
export function applySafetyPolicy(plan: ActionPlan, input: PlanRequest): ActionPlan {
  return { ...plan, ...safetyFields(input) };
}
