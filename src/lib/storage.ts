import { z } from "zod";
import { ActionPlanSchema, PlanRequestSchema } from "./schemas";
import { ImpactMetricsSchema } from "./impactCalculator";
import { AqiReadingSchema } from "./airQuality";
export const STORAGE_KEY = "vayuhearth.workspace.v2";
const WorkspaceSchema = z.object({
    version: z.literal(2), savedAt: z.string().datetime(),
    activeView: z.enum(["setup", "routine", "indoor", "impact", "community"]),
    form: PlanRequestSchema, activePayload: PlanRequestSchema,
    plan: ActionPlanSchema.nullable(), impactMetrics: ImpactMetricsSchema.nullable(),
    source: z.enum(["gemini", "simulation"]).nullable(), modelName: z.string().nullable(),
    fallbackReason: z.string().nullable(), preferSimulation: z.boolean(),
    liveAqiMeta: AqiReadingSchema.nullable(),
});
export type PersistedWorkspaceState = z.infer<typeof WorkspaceSchema>;
export function loadWorkspaceState(): PersistedWorkspaceState | null {
    if (typeof window === "undefined")
        return null;
    try {
        const value = WorkspaceSchema.safeParse(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"));
        if (!value.success)
            return null;
        const age = Date.now() - Date.parse(value.data.savedAt);
        // A plan is not a current advisory after a refresh more than 30 minutes later.
        if (age < -30_000 || age > 30 * 60 * 1000)
            return { ...value.data, plan: null, impactMetrics: null, source: null, modelName: null, activeView: "setup", liveAqiMeta: null };
        return value.data;
    }
    catch {
        return null;
    }
}
export function saveWorkspaceState(state: PersistedWorkspaceState): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
    catch { /* Storage is optional. */ }
}
export function clearWorkspaceState(): void {
    try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem("vayuhearth.workspace.v1");
    }
    catch { /* Private browsing may deny storage. */ }
}
