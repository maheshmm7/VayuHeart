import {
  ActionPlanSchema,
  PlanRequestSchema,
  type ActionPlan,
  type PlanRequest,
} from "./schemas";
import type { HouseholdImpactMetrics } from "./impactCalculator";

export const STORAGE_KEY = "vayuhearth.workspace.v1";

export interface PersistedWorkspaceState {
  activeView: "setup" | "routine" | "indoor" | "impact" | "community";
  form: PlanRequest;
  activePayload: PlanRequest;
  plan: ActionPlan | null;
  impactMetrics: HouseholdImpactMetrics | null;
  source: "gemini" | "simulation" | null;
  modelName: string | null;
  fallbackReason: string | null;
  preferSimulation: boolean;
  aqiOverrideEnabled: boolean;
  liveAqiMeta: {
    resolvedName: string;
    usAqi: number;
    pm25: number | null;
    fetchedAt: string;
  } | null;
}

/**
 * Safely loads persisted workspace state from localStorage, validating
 * form and plan payloads with Zod so stale/corrupt storage never crashes UI.
 */
export function loadWorkspaceState(): Partial<PersistedWorkspaceState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    const result: Partial<PersistedWorkspaceState> = {};

    if (
      parsed.activeView === "setup" ||
      parsed.activeView === "routine" ||
      parsed.activeView === "indoor" ||
      parsed.activeView === "impact" ||
      parsed.activeView === "community"
    ) {
      result.activeView = parsed.activeView;
    }

    if (parsed.form && typeof parsed.form === "object") {
      // Allow empty city during form editing while validating other fields safely
      const formObj = parsed.form as Record<string, unknown>;
      if (typeof formObj.city === "string" && formObj.city.trim() === "") {
        const withPlaceholder = PlanRequestSchema.safeParse({
          ...formObj,
          city: "placeholder",
        });
        if (withPlaceholder.success) {
          result.form = { ...withPlaceholder.data, city: "" };
        }
      } else {
        const validForm = PlanRequestSchema.safeParse(parsed.form);
        if (validForm.success) {
          result.form = validForm.data;
        }
      }
    }

    if (parsed.activePayload) {
      const validActive = PlanRequestSchema.safeParse(parsed.activePayload);
      if (validActive.success) {
        result.activePayload = validActive.data;
      }
    }

    if (parsed.plan) {
      const validPlan = ActionPlanSchema.safeParse(parsed.plan);
      if (validPlan.success) {
        result.plan = validPlan.data;
      }
    }

    if (parsed.impactMetrics && typeof parsed.impactMetrics === "object") {
      result.impactMetrics = parsed.impactMetrics as HouseholdImpactMetrics;
    }

    if (parsed.source === "gemini" || parsed.source === "simulation") {
      result.source = parsed.source;
    }
    if (typeof parsed.modelName === "string") {
      result.modelName = parsed.modelName;
    }
    if (typeof parsed.fallbackReason === "string" || parsed.fallbackReason === null) {
      result.fallbackReason = parsed.fallbackReason;
    }
    if (typeof parsed.preferSimulation === "boolean") {
      result.preferSimulation = parsed.preferSimulation;
    }
    if (typeof parsed.aqiOverrideEnabled === "boolean") {
      result.aqiOverrideEnabled = parsed.aqiOverrideEnabled;
    }
    if (parsed.liveAqiMeta && typeof parsed.liveAqiMeta === "object") {
      result.liveAqiMeta = parsed.liveAqiMeta as PersistedWorkspaceState["liveAqiMeta"];
    }

    return result;
  } catch {
    return null;
  }
}

export function saveWorkspaceState(state: PersistedWorkspaceState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode storage errors gracefully
  }
}

export function clearWorkspaceState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
