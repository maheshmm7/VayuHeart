"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { ActionPlanSchema, PlanRequestSchema, type PlanRequest } from "@/lib/schemas";
import { ImpactMetricsSchema } from "@/lib/impactCalculator";
import { DEFAULT_FORM, type StudioViewId } from "@/lib/plannerConfig";
import { clearWorkspaceState, loadWorkspaceState, saveWorkspaceState } from "@/lib/storage";
import { isFreshReading, type AqiReading } from "@/lib/airQuality";
export const PlanResponseSchema = z.object({ plan: ActionPlanSchema, impactMetrics: ImpactMetricsSchema,
    source: z.enum(["gemini", "simulation"]), model: z.string(), cached: z.boolean().optional(), fallbackReason: z.string().optional() });
export type PlanResponse = z.infer<typeof PlanResponseSchema>;
export function usePlanner() {
    const [form, setForm] = useState<PlanRequest>(DEFAULT_FORM);
    const [activePayload, setActivePayload] = useState<PlanRequest>(DEFAULT_FORM);
    const [result, setResult] = useState<PlanResponse | null>(null);
    const [view, setView] = useState<StudioViewId>("setup");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ready, setReady] = useState(false);
    const [generatedAt, setGeneratedAt] = useState<string | null>(null);
    const controller = useRef<AbortController | null>(null);
    const sequence = useRef(0);
    const invalidate = useCallback(() => { ++sequence.current; controller.current?.abort(); }, []);
    useEffect(() => {
        let active = true;
        void Promise.resolve().then(() => {
            if (!active)
                return;
            const saved = loadWorkspaceState();
            if (saved) {
                // Older saved profiles had free-text cities. Require an explicit place selection.
                setForm(saved.form.locationId ? saved.form : saved.activePayload.locationId ? saved.activePayload : { ...saved.form, city: "" });
                setActivePayload(saved.activePayload);
                if (saved.plan && saved.impactMetrics && saved.source) {
                    setResult({ plan: saved.plan, impactMetrics: saved.impactMetrics, source: saved.source, model: saved.modelName ?? "unknown", fallbackReason: saved.fallbackReason ?? undefined });
                    setGeneratedAt(saved.savedAt);
                    setView(saved.activeView);
                }
            }
            setReady(true);
        });
        return () => { active = false; invalidate(); };
    }, [invalidate]);
    useEffect(() => {
        if (!ready || !PlanRequestSchema.safeParse(form).success)
            return;
        saveWorkspaceState({ version: 2, savedAt: generatedAt ?? new Date().toISOString(), activeView: view, form, activePayload: result ? activePayload : form,
            plan: result?.plan ?? null, impactMetrics: result?.impactMetrics ?? null, source: result?.source ?? null,
            modelName: result?.model ?? null, fallbackReason: result?.fallbackReason ?? null,
            preferSimulation: false, liveAqiMeta: null });
    }, [ready, form, activePayload, result, view, generatedAt]);
    async function generate(payload: PlanRequest, reading: AqiReading | null) {
        const parsed = PlanRequestSchema.safeParse(payload);
        if (!parsed.success) {
            setError("Check your city and numeric inputs before generating a plan.");
            setView("setup");
            return;
        }
        if (!parsed.data.locationId || !isFreshReading(reading, parsed.data.city, Date.now(), parsed.data.locationId)) {
            setError("Select a place and wait for its current modelled air reading before creating a plan.");
            setView("setup");
            return;
        }
        const submitted = { ...parsed.data, aqiValue: reading!.usAqi, aqiSource: "modelled" as const };
        controller.current?.abort();
        const active = new AbortController();
        controller.current = active;
        const id = ++sequence.current;
        setBusy(true);
        setError(null);
        setView("routine");
        try {
            const response = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(submitted), signal: active.signal });
            const data: unknown = await response.json();
            if (!response.ok)
                throw new Error(response.status === 429 ? "Request limit reached. Please wait a minute and retry." : "The planner could not complete this request. Please retry.");
            const validated = PlanResponseSchema.parse(data);
            if (id !== sequence.current)
                return;
            setResult(validated);
            setActivePayload(submitted);
            setGeneratedAt(new Date().toISOString());
        }
        catch (reason) {
            if (id === sequence.current && !active.signal.aborted)
                setError(reason instanceof Error && !(reason instanceof z.ZodError) ? reason.message : "The planner returned an invalid response. Please retry.");
        }
        finally {
            if (id === sequence.current)
                setBusy(false);
        }
    }
    function reset() { ++sequence.current; controller.current?.abort(); clearWorkspaceState(); setForm(DEFAULT_FORM); setActivePayload(DEFAULT_FORM); setResult(null); setGeneratedAt(null); setView("setup"); setBusy(false); setError(null); }
    return { form, setForm, activePayload, result, view, setView, busy, error, ready, generatedAt, generate, reset };
}
