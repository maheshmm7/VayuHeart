import type { CommuteMode, EnergySource, PlanRequest, VentilationType } from "./schemas";

/**
 * Emission factors (kg CO2e per km) based on typical urban passenger transport averages.
 * Used for transparent, deterministic impact estimates so numbers are never hallucinated.
 */
const COMMUTE_KG_CO2_PER_KM: Record<CommuteMode, number> = {
  solo_car: 0.19,
  two_wheeler: 0.08,
  carpool: 0.075,
  public_transit: 0.045,
  walk_cycle: 0.0,
  work_from_home: 0.0,
};

const ENERGY_DAILY_SAVINGS_KG: Record<EnergySource, number> = {
  biomass_wood: 2.6,
  diesel_backup: 2.1,
  gas_stove: 0.85,
  electric_induction: 0.25,
};

const VENTILATION_EXPOSURE_GAIN_PCT: Record<VentilationType, number> = {
  leaky_windows: 36,
  standard_sealed: 28,
  hepa_equipped: 18,
};

export interface HouseholdImpactMetrics {
  dailyCo2SavedKg: number;
  monthlyCo2SavedKg: number;
  indoorExposureDropPct: number;
  soloTripsAvoidedPerWeek: number;
  methodologyNote: string;
}

export interface CommunityRippleMetrics {
  households: number;
  monthlyCo2SavedKg: number;
  weeklySoloTripsRemoved: number;
  cleanAirSanctuaryPeople: number;
  equivalentTreesMonth: number;
}

/**
 * Calculates conservative, deterministic emission and exposure-reduction estimates
 * per household from the user's current commute, energy, and home setup.
 */
export function calculateImpactMetrics(input: PlanRequest): HouseholdImpactMetrics {
  const baselineFactor = COMMUTE_KG_CO2_PER_KM[input.commuteMode];
  const targetFactor =
    input.commuteMode === "solo_car"
      ? COMMUTE_KG_CO2_PER_KM.public_transit
      : input.commuteMode === "two_wheeler"
        ? COMMUTE_KG_CO2_PER_KM.public_transit
        : 0;

  // Assumes adopting low-emission commute swaps 3 out of 5 weekdays + errand consolidation
  const commuteDeltaPerKm = Math.max(0, baselineFactor - targetFactor);
  const dailyCommuteSavings = commuteDeltaPerKm * input.dailyCommuteKm * 0.6;
  const energySavings = ENERGY_DAILY_SAVINGS_KG[input.energySource];
  const triggerBonus =
    input.mode === "community" && input.smogTriggers.includes("leaf_burning") ? 0.9 : 0.2;

  const dailyCo2SavedKg = Number((dailyCommuteSavings + energySavings + triggerBonus).toFixed(2));
  const monthlyCo2SavedKg = Number((dailyCo2SavedKg * 30).toFixed(1));

  // Combine indoor sealing/filtration hack impact scaled moderately by winter AQI severity
  const baseIndoorGain = VENTILATION_EXPOSURE_GAIN_PCT[input.ventilation];
  const aqiBoost = input.aqiValue >= 300 ? 12 : input.aqiValue >= 180 ? 7 : 3;
  const indoorExposureDropPct = Math.min(58, baseIndoorGain + aqiBoost);

  const soloTripsAvoidedPerWeek =
    input.commuteMode === "solo_car" || input.commuteMode === "two_wheeler"
      ? 6
      : input.commuteMode === "carpool"
        ? 4
        : 2;

  return {
    dailyCo2SavedKg,
    monthlyCo2SavedKg,
    indoorExposureDropPct,
    soloTripsAvoidedPerWeek,
    methodologyNote:
      "Conservative heuristic estimate assuming 3x/week low-emission commute shifts, clean cooking/heating habits, and window sealing + indoor air filtration during peak winter inversion hours.",
  };
}

export interface ImpactCategoryComparison {
  category: string;
  baselineScore: number;
  optimizedScore: number;
  unit: string;
}

/**
 * Generates baseline vs. optimized comparison pairs for accessible data visualization
 * across transport emissions, home energy emissions, and indoor PM2.5 exposure index.
 */
export function computeImpactBreakdown(input: PlanRequest): ImpactCategoryComparison[] {
  const baselineCommute = Number(
    (COMMUTE_KG_CO2_PER_KM[input.commuteMode] * input.dailyCommuteKm).toFixed(2),
  );
  const metrics = calculateImpactMetrics(input);
  const optimizedCommute = Math.max(
    0,
    Number((baselineCommute - Math.min(baselineCommute, metrics.dailyCo2SavedKg * 0.65)).toFixed(2)),
  );

  const baselineEnergy = ENERGY_DAILY_SAVINGS_KG[input.energySource] + 0.6;
  const optimizedEnergy = Number(
    Math.max(0.2, baselineEnergy - ENERGY_DAILY_SAVINGS_KG[input.energySource]).toFixed(2),
  );

  const baselineIndoorExposure = Math.round(input.aqiValue * 0.68);
  const optimizedIndoorExposure = Math.max(
    15,
    Math.round(baselineIndoorExposure * (1 - metrics.indoorExposureDropPct / 100)),
  );

  return [
    {
      category: "Daily Commute CO2e",
      baselineScore: baselineCommute,
      optimizedScore: optimizedCommute,
      unit: "kg/day",
    },
    {
      category: "Cooking & Heating CO2e",
      baselineScore: Number(baselineEnergy.toFixed(2)),
      optimizedScore: optimizedEnergy,
      unit: "kg/day",
    },
    {
      category: "Est. Indoor PM2.5 Index",
      baselineScore: baselineIndoorExposure,
      optimizedScore: optimizedIndoorExposure,
      unit: "index",
    },
  ];
}

/**
 * Scales verified per-household impact metrics across N participating households
 * to model collective neighborhood or society-level benefits.
 */
export function projectCommunityRipple(
  perHousehold: HouseholdImpactMetrics,
  households: number,
  avgPeoplePerHousehold = 3.5,
): CommunityRippleMetrics {
  const safeHouseholds = Math.max(1, Math.min(500, Math.round(households)));
  const monthlyCo2SavedKg = Number((perHousehold.monthlyCo2SavedKg * safeHouseholds).toFixed(1));
  const weeklySoloTripsRemoved = perHousehold.soloTripsAvoidedPerWeek * safeHouseholds;
  const cleanAirSanctuaryPeople = Math.round(safeHouseholds * avgPeoplePerHousehold);
  // Rough planning benchmark: ~1.8 kg CO2 absorbed per mature urban tree per month
  const equivalentTreesMonth = Math.max(1, Math.round(monthlyCo2SavedKg / 1.8));

  return {
    households: safeHouseholds,
    monthlyCo2SavedKg,
    weeklySoloTripsRemoved,
    cleanAirSanctuaryPeople,
    equivalentTreesMonth,
  };
}
