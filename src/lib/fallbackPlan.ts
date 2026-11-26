import type { HouseholdImpactMetrics } from "./impactCalculator";
import { VAYUHEARTH_DISCLAIMER } from "./promptBuilder";
import { getAqiSeverity } from "./sanitize";
import type { ActionPlan, PlanRequest } from "./schemas";

const COMMUTE_LABELS: Record<PlanRequest["commuteMode"], string> = {
  solo_car: "solo car commute",
  two_wheeler: "two-wheeler commute",
  public_transit: "public transit commute",
  carpool: "shared carpool",
  walk_cycle: "walking/cycling trips",
  work_from_home: "home-based routine",
};

const COMMUNITY_LABELS: Record<PlanRequest["communityType"], string> = {
  apartment_rwa: "Apartment / Housing Society",
  school_zone: "School & Parent Zone",
  street_block: "Neighborhood Street Block",
  workplace_hub: "Local Workplace Hub",
};

/**
 * Generates a deterministic, context-grounded plan when GEMINI_API_KEY is not set
 * or when offline simulation mode is active. Clearly surfaced in UI as Simulation Mode.
 */
export function buildGroundedFallbackPlan(
  input: PlanRequest,
  metrics: HouseholdImpactMetrics,
): ActionPlan {
  const severity = getAqiSeverity(input.aqiValue);
  const isCommunity = input.mode === "community";
  const scopeLabel = isCommunity
    ? `${COMMUNITY_LABELS[input.communityType]} (${input.communityHouseholds} households)`
    : `${input.householdSize}-member family`;

  const hasVulnerable = input.vulnerableGroups.length > 0;
  const avoidWindow =
    input.inversionPattern === "morning_evening_peak"
      ? "6:00 AM - 10:00 AM & 6:30 PM - 10:30 PM"
      : "All outdoor vigorous exertion (6:00 AM - 9:00 PM)";

  const commuteSwapText =
    input.commuteMode === "solo_car" || input.commuteMode === "two_wheeler"
      ? `Shift 3 weekdays of your ${input.dailyCommuteKm} km ${COMMUTE_LABELS[input.commuteMode]} to metro/bus or a 3-family carpool`
      : `Batch remaining errands into single midday loops to keep tailpipe cold-starts minimal`;

  const kitchenHackSteps =
    input.energySource === "biomass_wood"
      ? "Eliminate indoor solid-fuel smoke by transitioning cooking/heating to electric induction or LPG with cross-ventilation during midday."
      : input.energySource === "gas_stove"
        ? "Run the kitchen exhaust or crack a leeward window for 10 minutes while frying, and cover pots to cut cooking-time NO2 and ultrafine particles."
        : "Keep induction cooking covered and wipe surfaces with a damp microfiber cloth instead of dry sweeping to prevent resuspending settled PM2.5.";

  const sealingHack =
    input.ventilation === "leaky_windows"
      ? "Apply low-cost foam weatherstripping and door-bottom draft snakes on windward windows before sunset to block evening smog infiltration."
      : input.ventilation === "hepa_equipped"
        ? "Run your HEPA purifier on medium continuous mode in the main sleeping room 1 hour before bedtime and clean pre-filters weekly."
        : "Designate one inner bedroom as a 'clean-air sanctuary' with damp-towel sill sealing during severe evening inversion spikes.";

  return {
    headline: `${input.city} Winter Smog Plan for Your ${isCommunity ? "Community" : "Family"} (AQI ${input.aqiValue})`,
    riskSummary: `In ${input.city}, AQI ${input.aqiValue} (${severity.label}) creates high winter particulate concentration for your ${scopeLabel}. ${severity.advisory} Following these targeted shifts can save ~${metrics.dailyCo2SavedKg} kg CO2e/day and reduce indoor PM2.5 exposure by an estimated ${metrics.indoorExposureDropPct}%.`,
    airQualityWindow: {
      bestOutdoorWindow: "12:30 PM - 3:30 PM (Solar Dispersion Window)",
      avoidWindow,
      inversionNote:
        "Winter temperature inversions trap cold air and vehicle/heating exhaust near ground level at dawn and dusk; midday sunlight lifts the boundary layer and disperses particulates.",
    },
    dailyRoutine: [
      {
        timeBlock: "6:30 AM - 9:30 AM",
        title: isCommunity ? "Staggered No-Idle Morning Drop-Off" : "Seal Home & Shift Morning Exercise",
        action: isCommunity
          ? `Coordinate ${input.communityHouseholds} households around ${COMMUNITY_LABELS[input.communityType]} to stagger school/work departures by 15 minutes and enforce zero engine idling at gates.`
          : "Keep windows closed during early morning inversion, move brisk workouts indoors, and wear a well-fitted N95/KF94 mask if stepping out.",
        impactWhy:
          "Cold-start engines emit disproportionately high particulates; avoiding morning peak outdoor breathing cuts inhaled PM2.5 load substantially.",
        modeTag: isCommunity ? "community" : "family",
      },
      {
        timeBlock: "12:30 PM - 3:30 PM",
        title: "Midday Air-Flush & Consolidated Errands",
        action:
          "Open cross-ventilating windows for 15-20 minutes only if outdoor haze visibly lifts around midday, and batch groceries, pharmacy runs, and deliveries into one trip.",
        impactWhy:
          "Ventilating during peak solar mixing refreshes indoor CO2 without flooding rooms with stagnant morning smog, while trip-chaining saves ~2-4 solo trips/week.",
        modeTag: "shared",
      },
      {
        timeBlock: "5:30 PM - 8:30 PM",
        title: "Low-Emission Commute & Clean Cooking Window",
        action: `${commuteSwapText}. Pair evening meals with covered-pot cooking and immediate exhaust/fan circulation.`,
        impactWhy: `Reduces your household footprint by ~${metrics.monthlyCo2SavedKg} kg CO2e/month and prevents indoor cooking aerosols from stacking onto outdoor evening smog.`,
        modeTag: "family",
      },
      {
        timeBlock: "8:30 PM - 10:30 PM",
        title: isCommunity ? "Zero-Burn Night Patrol & Clean Sanctuary" : "Sanctuary Room Prep & Damp Dusting",
        action: isCommunity
          ? "Have society guards/volunteers halt overnight leaf/trash burning and shift backup generator tests strictly to midday."
          : "Wipe floors with a damp mop (never dry broom), seal bedroom gaps, and place moisture bowls or a DIY box-fan filter in sleeping spaces.",
        impactWhy:
          "One smoldering biomass pile at night spikes hyper-local PM2.5 for dozens of homes during calm winter inversions.",
        modeTag: isCommunity ? "community" : "shared",
      },
    ],
    indoorHacks: [
      {
        title: "Window & Door Gap Sealing",
        effortLevel: "Free (5 min)",
        steps: sealingHack,
        pm25Effect: `Helps cut outdoor-to-indoor particulate infiltration by ~${metrics.indoorExposureDropPct}% during peak haze hours.`,
      },
      {
        title: "Clean-Cook Kitchen Exhaust Habit",
        effortLevel: "Free (5 min)",
        steps: kitchenHackSteps,
        pm25Effect: "Prevents indoor PM2.5 and NO2 spikes that can exceed outdoor winter smog levels inside closed kitchens.",
      },
      {
        title: "DIY Box-Fan MERV-13 / Corsi-Rosenthal Filter",
        effortLevel: "Low-Cost DIY",
        steps:
          "Tape a MERV-13 pleated furnace filter tightly onto the intake side of a standard box fan (sealed cardboard shroud) and run it in the main living/sleeping room.",
        pm25Effect: "Delivers high clean-air delivery rate (CADR) at a fraction of commercial purifier cost, steadily scrubbing indoor fine dust.",
      },
    ],
    sustainableAlternatives: [
      {
        currentHabit: `Daily ${COMMUTE_LABELS[input.commuteMode]} (${input.dailyCommuteKm} km)`,
        suggestedSwap: commuteSwapText,
        feasibilityTip:
          "Start with Tuesday/Thursday transit or neighbor carpool days and track fuel savings over 2 weeks.",
        directImpact: `Eliminates ~${metrics.soloTripsAvoidedPerWeek} solo trips/week and saves ~${metrics.monthlyCo2SavedKg} kg CO2e/month.`,
      },
      {
        currentHabit: "Dry sweeping & unsealed winter heating drafts",
        suggestedSwap: "Wet mopping + heavy thermal curtains / draft stoppers",
        feasibilityTip:
          "Thermal curtains retain indoor warmth naturally, cutting space-heater runtime and dust resuspension together.",
        directImpact: "Cuts resuspended indoor dust immediately and lowers peak winter heating energy demand.",
      },
      {
        currentHabit: isCommunity
          ? "Individual deliveries, idling pickup lanes & dry leaf burning"
          : "Ad-hoc single-item orders & solo errands",
        suggestedSwap: isCommunity
          ? "Neighborhood compost bins + consolidated delivery locker window"
          : "Weekly consolidated errands + local pickup bundling",
        feasibilityTip:
          "Pin a shared pickup schedule in your building or family chat so everyone aligns around midday.",
        directImpact: "Directly cuts local diesel delivery and biomass smoke plumes in your immediate breathing zone.",
      },
    ],
    communityBridge: {
      actionTitle: `${input.city} Clean Winter Air Neighborhood Pact`,
      neighborPitch: `Hi neighbors! With ${input.city} AQI near ${input.aqiValue}, if ${input.communityHouseholds} households in our ${COMMUNITY_LABELS[input.communityType]} coordinate midday errands, zero-idling gates, and a shared carpool/no-burn rule, we can cut ~${Math.round(metrics.monthlyCo2SavedKg * input.communityHouseholds)} kg CO2e/month together.`,
      sharedSteps: [
        "Set a zero-idling & zero-leaf-burning norm across building gates and common areas.",
        "Launch a morning carpool/school-run sheet for families traveling along the same corridor.",
        "Create one shared filtered clean-air lounge during severe AQI days for seniors and young children.",
      ],
    },
    safetyNotice: hasVulnerable
      ? `Priority safeguard for ${input.vulnerableGroups.join(", ")}: Keep prescribed inhalers/medications accessible, monitor symptoms closely when AQI exceeds 200, and keep indoor exertion gentle during severe smog days.`
      : "Monitor local AQI updates before outdoor exercise; switch to fitted N95/KF94 masks if visibility drops or throat irritation occurs.",
    disclaimer: VAYUHEARTH_DISCLAIMER,
  };
}
