"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { AppButton } from "@/components/ui/Primitives";
import {
  computeImpactBreakdown,
  type HouseholdImpactMetrics,
} from "@/lib/impactCalculator";
import { VAYUHEARTH_DISCLAIMER } from "@/lib/promptBuilder";
import type { ActionPlan, PlanRequest } from "@/lib/schemas";
import {
  clearWorkspaceState,
  loadWorkspaceState,
  type PersistedWorkspaceState,
  saveWorkspaceState,
} from "@/lib/storage";
import { PlanResultsViews } from "./PlanResultsViews";
import { type FieldErrorItem, SetupGridView } from "./SetupGridView";
import { StudioSidebar, type StudioViewId } from "./StudioSidebar";
import { TermsPrivacyModal } from "./TermsPrivacyModal";

const DEFAULT_FORM: PlanRequest = {
  mode: "family",
  city: "",
  aqiValue: 160,
  inversionPattern: "morning_evening_peak",
  householdSize: 4,
  vulnerableGroups: ["children", "seniors"],
  commuteMode: "solo_car",
  dailyCommuteKm: 20,
  energySource: "gas_stove",
  ventilation: "standard_sealed",
  communityType: "apartment_rwa",
  communityHouseholds: 30,
  smogTriggers: ["school_traffic", "leaf_burning"],
  customNotes: "",
};

const PRESET_PROFILES: Record<"delhi_family" | "school_community", PlanRequest> = {
  delhi_family: {
    ...DEFAULT_FORM,
    mode: "family",
    city: "Delhi NCR",
    aqiValue: 360,
    householdSize: 4,
    vulnerableGroups: ["children", "seniors"],
    commuteMode: "solo_car",
    dailyCommuteKm: 24,
    energySource: "gas_stove",
    ventilation: "leaky_windows",
    customNotes: "School drop-off at 7:45 AM; grandparents live on ground floor.",
  },
  school_community: {
    ...DEFAULT_FORM,
    mode: "community",
    city: "Gurugram Sector 45",
    aqiValue: 280,
    communityType: "apartment_rwa",
    communityHouseholds: 45,
    smogTriggers: ["school_traffic", "leaf_burning", "diesel_generators"],
    commuteMode: "carpool",
    dailyCommuteKm: 16,
    energySource: "diesel_backup",
    ventilation: "standard_sealed",
    customNotes: "Society clubhouse can serve as a clean-air room for seniors.",
  },
};

const VIEW_HEADERS: Record<StudioViewId, { title: string; subtitle: string }> = {
  setup: {
    title: "Context & Setup",
    subtitle: "Configure location, live AQI, and family or community lifestyle",
  },
  routine: {
    title: "Daily Routine",
    subtitle: "Inversion-timed schedule tailored to your location and habits",
  },
  indoor: {
    title: "Indoor Air Hacks",
    subtitle: "Zero-cost sealing, kitchen exhaust, and DIY filtration tactics",
  },
  impact: {
    title: "Swaps & Impact",
    subtitle: "Baseline-vs-optimized metrics and realistic winter alternatives",
  },
  community: {
    title: "Community Pact",
    subtitle: "Scale household savings and copy a shareable neighborhood brief",
  },
};

interface PlanApiResponse {
  plan: ActionPlan;
  impactMetrics: HouseholdImpactMetrics;
  source: "gemini" | "simulation";
  model: string;
  fallbackReason?: string;
  error?: string;
}

/**
 * Minimalist Swiss Civic Studio shell with localStorage persistence across refreshes
 * and automatic live AQI synchronization when a city is entered.
 */
export function VayuHearthStudio() {
  const [hydrated, setHydrated] = useState(false);
  const [activeView, setActiveView] = useState<StudioViewId>("setup");
  const [form, setForm] = useState<PlanRequest>(DEFAULT_FORM);
  const [activePayload, setActivePayload] = useState<PlanRequest>(DEFAULT_FORM);
  const [plan, setPlan] = useState<ActionPlan | null>(null);
  const [impactMetrics, setImpactMetrics] = useState<HouseholdImpactMetrics | null>(null);
  const [source, setSource] = useState<"gemini" | "simulation" | null>(null);
  const [modelName, setModelName] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [preferSimulation, setPreferSimulation] = useState(false);
  const [aqiOverrideEnabled, setAqiOverrideEnabled] = useState(false);
  const [liveAqiMeta, setLiveAqiMeta] =
    useState<PersistedWorkspaceState["liveAqiMeta"]>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isLookingUpAqi, setIsLookingUpAqi] = useState(false);
  const [aqiStatusMessage, setAqiStatusMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorItem[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);

  const lastFetchedCityRef = useRef<string>("");

  // Restore saved workspace state on mount so browser refreshes keep city & plan
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      const saved = loadWorkspaceState();
      if (saved) {
        if (saved.activeView) setActiveView(saved.activeView);
        if (saved.form) setForm(saved.form);
        if (saved.activePayload) setActivePayload(saved.activePayload);
        if (saved.plan) setPlan(saved.plan);
        if (saved.impactMetrics) setImpactMetrics(saved.impactMetrics);
        if (saved.source) setSource(saved.source);
        if (saved.modelName) setModelName(saved.modelName);
        if (saved.fallbackReason !== undefined) setFallbackReason(saved.fallbackReason);
        if (saved.preferSimulation !== undefined) setPreferSimulation(saved.preferSimulation);
        if (saved.aqiOverrideEnabled !== undefined) setAqiOverrideEnabled(saved.aqiOverrideEnabled);
        if (saved.liveAqiMeta) {
          setLiveAqiMeta(saved.liveAqiMeta);
          lastFetchedCityRef.current = saved.form?.city.trim().toLowerCase() ?? "";
        }
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist workspace state whenever core fields or generated plan update
  useEffect(() => {
    if (!hydrated) return;
    saveWorkspaceState({
      activeView,
      form,
      activePayload,
      plan,
      impactMetrics,
      source,
      modelName,
      fallbackReason,
      preferSimulation,
      aqiOverrideEnabled,
      liveAqiMeta,
    });
  }, [
    hydrated,
    activeView,
    form,
    activePayload,
    plan,
    impactMetrics,
    source,
    modelName,
    fallbackReason,
    preferSimulation,
    aqiOverrideEnabled,
    liveAqiMeta,
  ]);

  const comparisonItems = useMemo(() => {
    if (!plan) return null;
    return computeImpactBreakdown(activePayload);
  }, [plan, activePayload]);

  const fetchLiveAqiForCity = useCallback(
    async (cityQuery: string, applyCityName: boolean) => {
      const trimmed = cityQuery.trim();
      if (trimmed.length < 2) return;

      setIsLookingUpAqi(true);
      setAqiStatusMessage("Fetching live AQI...");
      try {
        const response = await fetch(`/api/aqi?city=${encodeURIComponent(trimmed)}`);
        const data = (await response.json()) as {
          resolvedName?: string;
          usAqi?: number;
          pm25?: number | null;
          error?: string;
        };
        if (!response.ok || typeof data.usAqi !== "number") {
          setAqiStatusMessage(
            data.error ?? "Live AQI unavailable; enable simulation override if needed.",
          );
          return;
        }

        const safeAqi = Math.max(30, Math.min(500, data.usAqi));
        const meta = {
          resolvedName: data.resolvedName ?? trimmed,
          usAqi: safeAqi,
          pm25: data.pm25 ?? null,
          fetchedAt: new Date().toISOString(),
        };
        setLiveAqiMeta(meta);
        lastFetchedCityRef.current = trimmed.toLowerCase();

        setForm((prev) => ({
          ...prev,
          city: applyCityName && data.resolvedName ? data.resolvedName : prev.city,
          aqiValue: aqiOverrideEnabled ? prev.aqiValue : safeAqi,
        }));
        setAqiStatusMessage("Live reading synced from Open-Meteo.");
      } catch {
        setAqiStatusMessage("Live AQI offline; toggle simulation override below if needed.");
      } finally {
        setIsLookingUpAqi(false);
      }
    },
    [aqiOverrideEnabled],
  );

  // Automatically fetch live AQI when the user types a city (debounced 600ms)
  useEffect(() => {
    if (!hydrated || aqiOverrideEnabled) return;
    const trimmed = form.city.trim();
    if (trimmed.length < 3) return;
    if (trimmed.toLowerCase() === lastFetchedCityRef.current) return;

    const timer = setTimeout(() => {
      void fetchLiveAqiForCity(trimmed, false);
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrated, form.city, aqiOverrideEnabled, fetchLiveAqiForCity]);

  const generateForPayload = async (payload: PlanRequest) => {
    const errors: FieldErrorItem[] = [];
    if (payload.city.trim().length < 2) {
      errors.push({
        fieldId: "vh-city",
        message: "Enter a city or neighborhood name (at least 2 characters).",
      });
    }

    if (errors.length > 0) {
      setFieldErrors(errors);
      setActiveView("setup");
      return;
    }

    setFieldErrors([]);
    setApiError(null);
    setIsGenerating(true);
    setActiveView("routine");

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, preferSimulation }),
      });

      const data = (await response.json()) as PlanApiResponse;
      if (!response.ok) {
        setApiError(data.error || "Unable to generate your winter smog plan.");
        return;
      }

      setActivePayload(payload);
      setPlan(data.plan);
      setImpactMetrics(data.impactMetrics);
      setSource(data.source);
      setModelName(data.model);
      setFallbackReason(data.fallbackReason ?? null);
    } catch {
      setApiError("Network issue while contacting VayuHearth planner. Please retry.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreset = (presetKey: "delhi_family" | "school_community") => {
    const next = PRESET_PROFILES[presetKey];
    setAqiOverrideEnabled(true);
    setLiveAqiMeta(null);
    setAqiStatusMessage("Preset smog scenario loaded (manual simulation active).");
    setForm(next);
    void generateForPayload(next);
  };

  const handleResetWorkspace = () => {
    clearWorkspaceState();
    lastFetchedCityRef.current = "";
    setForm(DEFAULT_FORM);
    setActivePayload(DEFAULT_FORM);
    setPlan(null);
    setImpactMetrics(null);
    setSource(null);
    setModelName(null);
    setFallbackReason(null);
    setLiveAqiMeta(null);
    setAqiOverrideEnabled(false);
    setAqiStatusMessage(null);
    setFieldErrors([]);
    setApiError(null);
    setActiveView("setup");
  };

  const headerMeta = VIEW_HEADERS[activeView];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] lg:h-dvh lg:flex-row lg:overflow-hidden">
      <StudioSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        hasPlan={Boolean(plan)}
        isBusy={isGenerating || isLookingUpAqi}
        city={form.city}
        aqiValue={form.aqiValue}
        mode={form.mode}
        onSelectPreset={handlePreset}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Uniform Top Command Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate font-heading text-sm font-bold text-slate-900 sm:text-base">
              {headerMeta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {headerMeta.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-700 sm:inline-block">
              {form.mode} &middot;{" "}
              {form.city.trim().length >= 2 || liveAqiMeta || aqiOverrideEnabled
                ? `AQI ${form.aqiValue}`
                : "AQI --"}
            </span>
            {(plan || form.city.trim().length > 0) && (
              <AppButton
                variant="outline"
                size="sm"
                onClick={handleResetWorkspace}
                title="Clear saved location and action plan"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </AppButton>
            )}
            {activeView !== "setup" && (
              <AppButton
                variant="primary"
                size="sm"
                disabled={isGenerating}
                onClick={() => void generateForPayload(form)}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {plan ? "Regenerate" : "Generate Plan"}
              </AppButton>
            )}
          </div>
        </header>

        {/* Main Desktop Stage (single safe scroll only on short viewports, never outer-body double scroll) */}
        <main
          id="main-workspace"
          className="flex-1 p-4 sm:p-5 lg:min-h-0 lg:overflow-y-auto"
        >
          {activeView === "setup" ? (
            <SetupGridView
              form={form}
              onChange={setForm}
              onSubmit={() => void generateForPayload(form)}
              onLookupAqi={() => void fetchLiveAqiForCity(form.city, true)}
              onSelectPreset={handlePreset}
              isGenerating={isGenerating}
              isLookingUpAqi={isLookingUpAqi}
              aqiStatusMessage={aqiStatusMessage}
              liveAqiMeta={liveAqiMeta}
              aqiOverrideEnabled={aqiOverrideEnabled}
              onToggleAqiOverride={(enabled) => {
                setAqiOverrideEnabled(enabled);
                if (!enabled && liveAqiMeta) {
                  setForm((prev) => ({ ...prev, aqiValue: liveAqiMeta.usAqi }));
                }
              }}
              preferSimulation={preferSimulation}
              onToggleSimulation={setPreferSimulation}
              fieldErrors={fieldErrors}
            />
          ) : (
            <PlanResultsViews
              activeView={activeView}
              plan={plan}
              impactMetrics={impactMetrics}
              comparisonItems={comparisonItems}
              source={source}
              fallbackReason={fallbackReason}
              mode={activePayload.mode}
              initialCommunityHouseholds={activePayload.communityHouseholds}
              isLoading={isGenerating}
              errorMessage={apiError}
              onBackToSetup={() => setActiveView("setup")}
              onGenerateNow={() => void generateForPayload(form)}
            />
          )}
        </main>

        {/* Compact Persistent Disclaimer Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-500 sm:px-6">
          <p title={VAYUHEARTH_DISCLAIMER}>
            <strong className="text-slate-700">Disclaimer:</strong> Informational winter air
            guidance only &mdash; not medical, environmental engineering, emergency, or legal advice.
          </p>
          <button
            type="button"
            onClick={() => setTermsOpen(true)}
            className="vh-press shrink-0 rounded-[6px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#1E3A8A] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
          >
            Terms &amp; Privacy
          </button>
        </footer>
      </div>

      <TermsPrivacyModal open={termsOpen} onClose={() => setTermsOpen(false)} />
    </div>
  );
}
