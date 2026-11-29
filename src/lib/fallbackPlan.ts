import type { HouseholdImpactMetrics } from "./impactCalculator";
import { COMMUTE_LABELS } from "./impactCalculator";
import { safetyFields } from "./guidance";
import { getAqiSeverity } from "./sanitize";
import type { ActionPlan, PlanRequest } from "./schemas";

/** Offline guidance is deliberately labelled separately from Gemini generation. */
export function buildGroundedFallbackPlan(input: PlanRequest, metrics: HouseholdImpactMetrics): ActionPlan {
  const community = input.mode === "community";
  const target = COMMUTE_LABELS[input.targetCommuteMode ?? "public_transit"];
  const days = input.swapDaysPerWeek ?? 3;
  const noTravel = input.commuteMode === "work_from_home" || input.dailyCommuteKm === 0;
  const travelAction = noTravel ? "Keep the zero-commute routine. Combine any optional errands when practical; no commute saving is claimed."
    : `If feasible, replace ${days} of 5 weekly ${input.dailyCommuteKm} km round trips with ${target}. Avoid extra outdoor exposure during poor air conditions.`;
  const indoorAction = input.ventilation === "hepa_equipped"
    ? "Use your existing purifier in the occupied room, sized for that room. Follow the maker's filter and operating instructions; avoid ozone-generating devices."
    : "Reduce indoor sources: avoid smoking, candles and incense; damp-wipe dusty surfaces. When outdoor air is polluted, reduce infiltration without blocking required ventilation.";
  const cookingAction = input.energySource === "biomass_wood"
    ? "Avoid indoor solid-fuel smoke. Explore a cleaner cooking option where affordable and safe; retain required ventilation and follow local installation advice."
    : input.energySource === "diesel_backup"
      ? "Keep generator exhaust outside and away from doors and windows. Never run a generator indoors or in an attached garage. Reduce unnecessary operation."
      : "Use an externally vented kitchen extractor when cooking, cover pots where appropriate and reduce smoke. Recirculating fans do not remove all gases.";
  const sharedSteps = ["Agree a no-idling policy at entrances and school gates.",
    input.smogTriggers.includes("leaf_burning") ? "Arrange approved leaf collection or composting instead of burning." : "Combine optional deliveries and journeys where practical.",
    "Nominate a volunteer to share official air-quality updates and check on residents who need support."];
  return {
    headline: `${input.city}: your ${community ? "community" : "family"} clean-air plan`,
    riskSummary: `US AQI ${input.aqiValue}: ${getAqiSeverity(input.aqiValue).label}. Based on modelled outdoor conditions. Prioritise exposure precautions today; transport savings describe a separate illustrative estimate.`,
    ...safetyFields(input),
    dailyRoutine: [
      { timeBlock: "Before leaving", title: "Check conditions, then decide", action: `${getAqiSeverity(input.aqiValue).advisory} Check local alerts before school, work or errands.`, impactWhy: "Changing activity in response to actual conditions can reduce exposure. A clock time alone does not establish safety.", modeTag: "shared" },
      { timeBlock: "Travel", title: noTravel ? "Keep unnecessary trips off the road" : "Choose your lower-emission journey", action: travelAction, impactWhy: `Selected commute scenario: approximately ${metrics.weeklyCo2SavedKg} kg CO2e saved per week. This is not a measured change in local pollution.`, modeTag: "shared" },
      { timeBlock: "At home", title: "Reduce pollution at its source", action: cookingAction, impactWhy: "Source control prevents additional pollutants accumulating indoors. The size of any benefit depends on your home and equipment.", modeTag: "family" },
      { timeBlock: "Together", title: community ? "Coordinate a practical community action" : "Prepare a cleaner occupied room", action: community ? sharedSteps[0] : indoorAction, impactWhy: "Small actions can improve daily routines without claiming an unmeasured health benefit.", modeTag: community ? "community" : "family" },
    ],
    indoorHacks: [
      { title: "Reduce indoor sources", effortLevel: "Free (5 min)", steps: indoorAction, pm25Effect: "Reduces avoidable sources or infiltration; no numerical exposure reduction is claimed." },
      { title: "Cook with effective extraction", effortLevel: "Free (5 min)", steps: cookingAction, pm25Effect: "Source control and extraction can reduce pollutant accumulation. Particle filters do not remove every gas." },
      { title: input.budget === "equipment" ? "Choose room-sized particle filtration" : "Start with what you have", effortLevel: input.budget === "equipment" ? "Equipment" : "Free (5 min)",
        steps: input.budget === "equipment" ? "Compare room size and clean-air delivery rate before buying a particle filter. Check replacement costs and avoid ozone generators." : "Damp-wipe surfaces and avoid smoke-producing activities. Check local clean-air spaces if home filtration is unavailable. Do not treat water bowls or plants as air filters.",
        pm25Effect: "Benefits depend on airflow, room size, maintenance and pollution sources. Indoor measurements are needed to quantify changes." },
    ],
    sustainableAlternatives: [
      { currentHabit: COMMUTE_LABELS[input.commuteMode], suggestedSwap: noTravel ? "Maintain your zero-commute routine" : `${days} days/week using ${target}`, feasibilityTip: travelAction, directImpact: `Illustrative commute-only saving: ${metrics.monthlyCo2SavedKg} kg CO2e/month; ${metrics.soloTripsAvoidedPerWeek} solo trips/week replaced.` },
      { currentHabit: "Unnecessary indoor smoke and dust", suggestedSwap: "Source control and damp cleaning", feasibilityTip: "Use existing cleaning supplies first; avoid buying equipment before assessing the room.", directImpact: "Qualitative indoor air benefit; no percentage or carbon saving assigned." },
      { currentHabit: "Separate optional journeys", suggestedSwap: "Coordinate errands and no-idling stops", feasibilityTip: community ? sharedSteps[0] : "Agree a practical weekly shopping list and combine stops when possible.", directImpact: "May reduce fuel use and local exhaust. Not added to the commute total to avoid double counting." },
    ],
    communityBridge: { actionTitle: `${input.city} clean-air agreement`, neighborPitch: "Join a practical no-idling and cleaner-air routine. Use the participation slider to explore an illustrative shared commute scenario, assuming each household makes the same change.", sharedSteps },
  };
}
