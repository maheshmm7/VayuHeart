import { z } from "zod";
import { sanitizeText } from "./sanitize";

export const ScopeModeSchema = z.enum(["family", "community"]);
export type ScopeMode = z.infer<typeof ScopeModeSchema>;

export const InversionPatternSchema = z.enum(["morning_evening_peak", "all_day_haze"]);
export type InversionPattern = z.infer<typeof InversionPatternSchema>;

export const VulnerableGroupSchema = z.enum([
  "children",
  "seniors",
  "respiratory",
  "outdoor_workers",
]);
export type VulnerableGroup = z.infer<typeof VulnerableGroupSchema>;

export const CommuteModeSchema = z.enum([
  "solo_car",
  "two_wheeler",
  "public_transit",
  "carpool",
  "walk_cycle",
  "work_from_home",
]);
export type CommuteMode = z.infer<typeof CommuteModeSchema>;

export const EnergySourceSchema = z.enum([
  "gas_stove",
  "biomass_wood",
  "electric_induction",
  "diesel_backup",
]);
export type EnergySource = z.infer<typeof EnergySourceSchema>;

export const VentilationTypeSchema = z.enum([
  "leaky_windows",
  "standard_sealed",
  "hepa_equipped",
]);
export type VentilationType = z.infer<typeof VentilationTypeSchema>;

export const CommunityTypeSchema = z.enum([
  "apartment_rwa",
  "school_zone",
  "street_block",
  "workplace_hub",
]);
export type CommunityType = z.infer<typeof CommunityTypeSchema>;

export const SmogTriggerSchema = z.enum([
  "school_traffic",
  "leaf_burning",
  "diesel_generators",
  "construction_dust",
  "crop_inversion",
]);
export type SmogTrigger = z.infer<typeof SmogTriggerSchema>;

export const PlanRequestSchema = z.object({
  mode: ScopeModeSchema,
  locationId: z.number().int().positive().optional(),
  city: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .refine((v) => v.length >= 2, "Please enter a city or neighborhood (at least 2 characters)."),
  aqiValue: z.number().int().min(0).max(500),
  aqiSource: z.literal("modelled").optional(),
  targetCommuteMode: CommuteModeSchema.optional(),
  swapDaysPerWeek: z.number().int().min(0).max(5).optional(),
  budget: z.enum(["free", "low_cost", "equipment"]).optional(),
  inversionPattern: InversionPatternSchema.default("morning_evening_peak"),
  householdSize: z.coerce.number().int().min(1).max(15).default(4),
  vulnerableGroups: z.array(VulnerableGroupSchema).max(4).default(["children", "seniors"]),
  commuteMode: CommuteModeSchema.default("solo_car"),
  dailyCommuteKm: z.coerce.number().min(0).max(150).default(18),
  energySource: EnergySourceSchema.default("gas_stove"),
  ventilation: VentilationTypeSchema.default("standard_sealed"),
  communityType: CommunityTypeSchema.default("apartment_rwa"),
  communityHouseholds: z.coerce.number().int().min(2).max(500).default(25),
  smogTriggers: z
    .array(SmogTriggerSchema)
    .max(5)
    .default(["school_traffic", "leaf_burning"]),
  customNotes: z
    .string()
    .optional()
    .default("")
    .transform((v) => sanitizeText(v, 240)),
});

export type PlanRequest = z.infer<typeof PlanRequestSchema>;

export const RoutineItemSchema = z.object({
  timeBlock: z.string().min(2).max(60),
  title: z.string().min(2).max(100),
  action: z.string().min(5).max(320),
  impactWhy: z.string().min(5).max(260),
  modeTag: z.enum(["family", "community", "shared"]),
});

export const IndoorHackSchema = z.object({
  title: z.string().min(2).max(100),
  effortLevel: z.enum(["Free (5 min)", "Low-Cost DIY", "Equipment"]),
  steps: z.string().min(5).max(320),
  pm25Effect: z.string().min(5).max(200),
});

export const SustainableAlternativeSchema = z.object({
  currentHabit: z.string().min(2).max(120),
  suggestedSwap: z.string().min(2).max(160),
  feasibilityTip: z.string().min(5).max(240),
  directImpact: z.string().min(5).max(220),
});

export const ActionPlanSchema = z.object({
  headline: z.string().min(5).max(160),
  riskSummary: z.string().min(10).max(450),
  airQualityWindow: z.object({
    bestOutdoorWindow: z.string().min(3).max(120),
    avoidWindow: z.string().min(3).max(120),
    inversionNote: z.string().min(10).max(280),
  }),
  dailyRoutine: z.array(RoutineItemSchema).min(3).max(6),
  indoorHacks: z.array(IndoorHackSchema).min(3).max(5),
  sustainableAlternatives: z.array(SustainableAlternativeSchema).min(3).max(5),
  communityBridge: z.object({
    actionTitle: z.string().min(4).max(120),
    neighborPitch: z.string().min(10).max(320),
    sharedSteps: z.array(z.string().min(4).max(180)).min(2).max(4),
  }),
  safetyNotice: z.string().min(10).max(320),
  disclaimer: z.string().min(10).max(360),
});

export type ActionPlan = z.infer<typeof ActionPlanSchema>;
