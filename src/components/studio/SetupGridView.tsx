"use client";

import React, { useMemo, useRef } from "react";
import {
  Building2,
  Home,
  MapPin,
  Radio,
  RefreshCw,
  Sparkles,
  Trees,
  Wind,
} from "lucide-react";
import {
  AppButton,
  AppCard,
  AppInput,
  AppSelect,
  type SelectOption,
} from "@/components/ui/Primitives";
import {
  calculateImpactMetrics,
  computeImpactBreakdown,
  projectCommunityRipple,
} from "@/lib/impactCalculator";
import { getAqiSeverity } from "@/lib/sanitize";
import type {
  CommunityType,
  CommuteMode,
  EnergySource,
  InversionPattern,
  PlanRequest,
  SmogTrigger,
  VentilationType,
  VulnerableGroup,
} from "@/lib/schemas";
import type { PersistedWorkspaceState } from "@/lib/storage";
import { ImpactChart } from "./ImpactChart";
import { ScopeSwitcher } from "./ScopeSwitcher";

export interface FieldErrorItem {
  fieldId: string;
  message: string;
}

interface SetupGridViewProps {
  form: PlanRequest;
  onChange: (next: PlanRequest) => void;
  onSubmit: () => void;
  onLookupAqi: () => void;
  onSelectPreset: (preset: "delhi_family" | "school_community") => void;
  isGenerating: boolean;
  isLookingUpAqi: boolean;
  aqiStatusMessage: string | null;
  liveAqiMeta: PersistedWorkspaceState["liveAqiMeta"];
  aqiOverrideEnabled: boolean;
  onToggleAqiOverride: (enabled: boolean) => void;
  preferSimulation: boolean;
  onToggleSimulation: (value: boolean) => void;
  fieldErrors: FieldErrorItem[];
}

const VULNERABLE_OPTIONS: Array<{ id: VulnerableGroup; label: string }> = [
  { id: "children", label: "Children (<12)" },
  { id: "seniors", label: "Seniors (65+)" },
  { id: "respiratory", label: "Asthma / Sensitive" },
  { id: "outdoor_workers", label: "Outdoor Workers" },
];

const TRIGGER_OPTIONS: Array<{ id: SmogTrigger; label: string }> = [
  { id: "school_traffic", label: "School Traffic" },
  { id: "leaf_burning", label: "Leaf Burning" },
  { id: "diesel_generators", label: "Diesel Backup" },
  { id: "construction_dust", label: "Dust Plumes" },
  { id: "crop_inversion", label: "Inversion" },
];

const AQI_PRESETS = [
  { label: "115", value: 115 },
  { label: "195", value: 195 },
  { label: "335", value: 335 },
  { label: "440", value: 440 },
];

const INVERSION_OPTIONS: Array<SelectOption<InversionPattern>> = [
  { value: "morning_evening_peak", label: "Morning & Evening Inversion" },
  { value: "all_day_haze", label: "All-Day Trapped Winter Haze" },
];

const COMMUNITY_OPTIONS: Array<SelectOption<CommunityType>> = [
  { value: "apartment_rwa", label: "Apartment / Housing Society" },
  { value: "school_zone", label: "School & Parent Zone" },
  { value: "street_block", label: "Neighborhood Street Block" },
  { value: "workplace_hub", label: "Local Workplace Hub" },
];

const COMMUTE_OPTIONS: Array<SelectOption<CommuteMode>> = [
  { value: "solo_car", label: "Solo Petrol / Diesel Car" },
  { value: "two_wheeler", label: "Motorbike / Scooter" },
  { value: "carpool", label: "Carpool / Shared Van" },
  { value: "public_transit", label: "Metro / Bus Transit" },
  { value: "walk_cycle", label: "Walk / Cycle" },
  { value: "work_from_home", label: "Work From Home" },
];

const ENERGY_OPTIONS: Array<SelectOption<EnergySource>> = [
  { value: "gas_stove", label: "Gas Stove / LPG" },
  { value: "electric_induction", label: "Electric / Induction" },
  { value: "biomass_wood", label: "Wood / Biomass / Coal" },
  { value: "diesel_backup", label: "Diesel Generator Backup" },
];

const VENTILATION_OPTIONS: Array<SelectOption<VentilationType>> = [
  { value: "leaky_windows", label: "Drafty / Older Windows" },
  { value: "standard_sealed", label: "Standard Sealed Home" },
  { value: "hepa_equipped", label: "HEPA Air Purifier Available" },
];

/**
 * Tight, zero-dead-space 4-band Swiss Studio Grid:
 * - Band 1: Scope + Location + Live AQI Reading
 * - Band 2: 3 naturally-sized equal-height context cards
 * - Band 3: Live Baseline-vs-Optimized ImpactChart updating in real time
 * - Band 4: KPI Strip + Simulation Switch + Generate Plan CTA
 */
export function SetupGridView({
  form,
  onChange,
  onSubmit,
  onLookupAqi,
  onSelectPreset,
  isGenerating,
  isLookingUpAqi,
  aqiStatusMessage,
  liveAqiMeta,
  aqiOverrideEnabled,
  onToggleAqiOverride,
  preferSimulation,
  onToggleSimulation,
  fieldErrors,
}: SetupGridViewProps) {
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const hasAqiReading = Boolean(liveAqiMeta) || aqiOverrideEnabled || form.city.trim().length >= 2;
  const severity = getAqiSeverity(form.aqiValue);
  const cityError = fieldErrors.find((err) => err.fieldId === "vh-city")?.message;

  const previewMetrics = useMemo(() => calculateImpactMetrics(form), [form]);
  const previewBreakdown = useMemo(() => computeImpactBreakdown(form), [form]);
  const previewRipple = useMemo(
    () =>
      projectCommunityRipple(
        previewMetrics,
        form.mode === "community" ? form.communityHouseholds : 25,
      ),
    [previewMetrics, form.mode, form.communityHouseholds],
  );

  const setField = <K extends keyof PlanRequest>(key: K, value: PlanRequest[K]) => {
    onChange({ ...form, [key]: value });
  };

  const toggleVulnerable = (group: VulnerableGroup) => {
    const exists = form.vulnerableGroups.includes(group);
    const next = exists
      ? form.vulnerableGroups.filter((item) => item !== group)
      : [...form.vulnerableGroups, group];
    setField("vulnerableGroups", next);
  };

  const toggleTrigger = (trigger: SmogTrigger) => {
    const exists = form.smogTriggers.includes(trigger);
    const next = exists
      ? form.smogTriggers.filter((item) => item !== trigger)
      : [...form.smogTriggers, trigger];
    setField("smogTriggers", next);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
    if (form.city.trim().length < 2) {
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus();
      });
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleFormSubmit}
      className="flex h-full flex-col justify-between gap-3"
      aria-label="Winter smog profile and lifestyle context"
    >
      {/* Mobile-only Quick Demo Row */}
      <div className="flex flex-wrap gap-2 lg:hidden">
        <AppButton
          variant="outline"
          size="sm"
          disabled={isGenerating}
          onClick={() => onSelectPreset("delhi_family")}
          className="flex-1"
        >
          <Home className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
          Demo: Delhi Family
        </AppButton>
        <AppButton
          variant="outline"
          size="sm"
          disabled={isGenerating}
          onClick={() => onSelectPreset("school_community")}
          className="flex-1"
        >
          <Building2 className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
          Demo: Community
        </AppButton>
      </div>

      {/* Focusable Error Summary */}
      {fieldErrors.length > 0 && (
        <div
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
          aria-labelledby="vh-error-summary-title"
          className="rounded-[10px] border border-red-300 bg-red-50 px-4 py-2 text-xs text-red-900 focus:outline-2 focus:outline-offset-2 focus:outline-red-600"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id="vh-error-summary-title" className="font-heading font-bold">
              Please fix:
            </h2>
            {fieldErrors.map((err) => (
              <a
                key={err.fieldId}
                href={`#${err.fieldId}`}
                className="font-semibold underline hover:text-red-950"
              >
                {err.message}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* BAND 1: Unified Scope + Location + Live AQI Header Bar */}
      <AppCard className="grid grid-cols-1 items-end gap-3 p-3.5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ScopeSwitcher mode={form.mode} onChange={(mode) => setField("mode", mode)} />
        </div>

        <div className="lg:col-span-4">
          <label
            htmlFor="vh-city"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
          >
            City or Neighborhood
          </label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <AppInput
                id="vh-city"
                type="text"
                minLength={2}
                maxLength={80}
                hasError={Boolean(cityError)}
                aria-invalid={Boolean(cityError)}
                aria-describedby={cityError ? "vh-city-error" : undefined}
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                placeholder="Enter city (e.g., Chennai, Delhi)"
                className="h-[46px] pl-9"
              />
            </div>
            <AppButton
              variant="outline"
              size="md"
              onClick={onLookupAqi}
              disabled={isLookingUpAqi || form.city.trim().length < 2}
              aria-label="Refresh live AQI"
              className="h-[46px]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLookingUpAqi ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isLookingUpAqi ? "Sync..." : "Live AQI"}
            </AppButton>
          </div>
          {cityError && (
            <p id="vh-city-error" className="mt-1 text-xs font-semibold text-red-700">
              {cityError}
            </p>
          )}
        </div>

        <div className="lg:col-span-4">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Radio
              className={`h-3 w-3 shrink-0 ${
                liveAqiMeta ? "text-emerald-600" : "text-slate-400"
              }`}
              aria-hidden="true"
            />
            {aqiOverrideEnabled ? "Simulated AQI" : "Live AQI Reading"}
          </span>
          <div className="mt-1.5 flex h-[46px] items-center justify-between gap-2 rounded-[10px] border border-slate-200 bg-slate-50 px-3">
            <p className="font-mono-metric whitespace-nowrap text-sm font-bold text-[#1E3A8A]">
              {hasAqiReading ? `AQI ${form.aqiValue}` : "AQI --"}
            </p>
            <span
              title={hasAqiReading ? severity.label : "Set City"}
              className="shrink-0 whitespace-nowrap rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-[#C2410C] ring-1 ring-orange-200"
            >
              {hasAqiReading ? severity.shortLabel : "Set City"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 lg:col-span-12">
          <p className="text-[11px] text-slate-500" aria-live="polite">
            {aqiStatusMessage ??
              (liveAqiMeta
                ? `Synced for ${liveAqiMeta.resolvedName}${
                    liveAqiMeta.pm25 != null ? ` · PM2.5 ${liveAqiMeta.pm25} µg/m³` : ""
                  }`
                : "Enter a city above to auto-sync live Open-Meteo air quality.")}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {aqiOverrideEnabled && (
              <div className="flex items-center gap-2">
                <input
                  id="vh-aqi"
                  aria-label="Simulated AQI Level"
                  type="range"
                  min={30}
                  max={500}
                  step={5}
                  value={form.aqiValue}
                  onChange={(e) => setField("aqiValue", Number(e.target.value))}
                  className="w-28 cursor-pointer accent-[#1E3A8A]"
                />
                <div className="flex gap-1">
                  {AQI_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setField("aqiValue", preset.value)}
                      className={`vh-press h-7 rounded-[6px] border px-2 text-[11px] font-semibold ${
                        form.aqiValue === preset.value
                          ? "border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
              <input
                type="checkbox"
                checked={aqiOverrideEnabled}
                onChange={(e) => onToggleAqiOverride(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#1E3A8A]"
              />
              Simulate custom / what-if AQI (optional)
            </label>
          </div>
        </div>
      </AppCard>

      {/* BAND 2: Three Natural-Height Aligned Context Columns (no stretched empty bellies) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Column 1: Profile */}
        <AppCard className="space-y-2.5 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {form.mode === "family" ? "1. Household Profile" : "1. Community Profile"}
          </p>

          {form.mode === "family" ? (
            <>
              <div>
                <label
                  htmlFor="vh-household-size"
                  className="flex justify-between text-xs font-semibold text-slate-800"
                >
                  <span>Household Members</span>
                  <span className="font-mono-metric text-[#1E3A8A]">{form.householdSize}</span>
                </label>
                <input
                  id="vh-household-size"
                  type="range"
                  min={1}
                  max={12}
                  value={form.householdSize}
                  onChange={(e) => setField("householdSize", Number(e.target.value))}
                  className="mt-1.5 w-full cursor-pointer accent-[#1E3A8A]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  Vulnerable Members
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {VULNERABLE_OPTIONS.map((opt) => {
                    const checked = form.vulnerableGroups.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-[11px] font-medium leading-tight transition-colors ${
                          checked
                            ? "border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVulnerable(opt.id)}
                          className="shrink-0 rounded accent-[#1E3A8A]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                {form.vulnerableGroups.length > 0
                  ? `Priority protection active for ${form.vulnerableGroups.length} sensitive group(s).`
                  : "No sensitive groups marked; general adult exposure thresholds apply."}
              </p>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor="vh-community-type"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Community Type
                </label>
                <div className="mt-1">
                  <AppSelect
                    id="vh-community-type"
                    value={form.communityType}
                    options={COMMUNITY_OPTIONS}
                    onChange={(val) => setField("communityType", val)}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="vh-community-count"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Participating Households
                </label>
                <div className="mt-1">
                  <AppInput
                    id="vh-community-count"
                    type="number"
                    min={2}
                    max={500}
                    value={form.communityHouseholds}
                    onChange={(e) =>
                      setField("communityHouseholds", Math.max(2, Number(e.target.value) || 2))
                    }
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-800">Local Triggers</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {TRIGGER_OPTIONS.map((opt) => {
                    const active = form.smogTriggers.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTrigger(opt.id)}
                        className={`vh-press h-8 rounded-[8px] border px-2 text-[11px] font-semibold ${
                          active
                            ? "border-[#1E3A8A] bg-[#1E3A8A] text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </AppCard>

        {/* Column 2: Commute & Smog Timing */}
        <AppCard className="space-y-2.5 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            2. Mobility &amp; Inversion Timing
          </p>

          <div>
            <label htmlFor="vh-commute" className="block text-xs font-semibold text-slate-800">
              Primary Commute
            </label>
            <div className="mt-1">
              <AppSelect
                id="vh-commute"
                value={form.commuteMode}
                options={COMMUTE_OPTIONS}
                onChange={(val) => setField("commuteMode", val)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="vh-commute-km" className="block text-xs font-semibold text-slate-800">
              Daily Round-Trip Distance (km)
            </label>
            <div className="mt-1">
              <AppInput
                id="vh-commute-km"
                type="number"
                min={0}
                max={150}
                value={form.dailyCommuteKm}
                onChange={(e) =>
                  setField(
                    "dailyCommuteKm",
                    Math.max(0, Math.min(150, Number(e.target.value) || 0)),
                  )
                }
              />
            </div>
          </div>

          <div>
            <label htmlFor="vh-inversion" className="block text-xs font-semibold text-slate-800">
              Winter Smog Pattern
            </label>
            <div className="mt-1">
              <AppSelect
                id="vh-inversion"
                value={form.inversionPattern}
                options={INVERSION_OPTIONS}
                onChange={(val) => setField("inversionPattern", val)}
              />
            </div>
          </div>
        </AppCard>

        {/* Column 3: Home Energy & Indoor Air */}
        <AppCard className="space-y-2.5 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            3. Home Energy &amp; Indoor Air
          </p>

          <div>
            <label htmlFor="vh-energy" className="block text-xs font-semibold text-slate-800">
              Cooking / Heating Fuel
            </label>
            <div className="mt-1">
              <AppSelect
                id="vh-energy"
                value={form.energySource}
                options={ENERGY_OPTIONS}
                onChange={(val) => setField("energySource", val)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="vh-ventilation" className="block text-xs font-semibold text-slate-800">
              Home Sealing &amp; Filtration
            </label>
            <div className="mt-1">
              <AppSelect
                id="vh-ventilation"
                value={form.ventilation}
                options={VENTILATION_OPTIONS}
                onChange={(val) => setField("ventilation", val)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="vh-notes" className="block text-xs font-semibold text-slate-800">
              Extra Context <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <div className="mt-1">
              <AppInput
                id="vh-notes"
                type="text"
                maxLength={240}
                value={form.customNotes ?? ""}
                onChange={(e) => setField("customNotes", e.target.value)}
                placeholder="e.g., School run at 7:45 AM..."
              />
            </div>
          </div>
        </AppCard>
      </div>

      {/* BAND 3: Live Baseline-vs-Optimized Impact Visualization */}
      <ImpactChart
        items={previewBreakdown}
        compact
        title="Live Baseline vs. Optimized Impact Preview"
        subtitle="Updates immediately as you adjust commute, energy, or sealing inputs."
      />

      {/* BAND 4: Full-Width KPI + Simulation Switch + Generate CTA */}
      <AppCard className="bg-slate-50/70 p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-[10px] border border-slate-200 bg-white px-3 py-1.5">
              <p className="text-[11px] font-medium text-slate-500">Est. CO2e Saved</p>
              <p className="font-mono-metric text-sm font-bold text-slate-900">
                {previewMetrics.monthlyCo2SavedKg} kg/mo
              </p>
            </div>
            <div className="rounded-[10px] border border-slate-200 bg-white px-3 py-1.5">
              <p className="text-[11px] font-medium text-slate-500">Indoor PM2.5</p>
              <p className="font-mono-metric text-sm font-bold text-[#1E3A8A]">
                -{previewMetrics.indoorExposureDropPct}%
              </p>
            </div>
            <div className="rounded-[10px] border border-slate-200 bg-white px-3 py-1.5">
              <p className="text-[11px] font-medium text-slate-500">Solo Trips Cut</p>
              <p className="font-mono-metric text-sm font-bold text-slate-900">
                {previewMetrics.soloTripsAvoidedPerWeek}/wk
              </p>
            </div>
            <div className="rounded-[10px] border border-orange-200 bg-orange-50/80 px-3 py-1.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-[#C2410C]">
                <Trees className="h-3 w-3" aria-hidden="true" />
                {previewRipple.households}-Home Ripple
              </p>
              <p className="font-mono-metric text-sm font-bold text-[#C2410C]">
                {previewRipple.monthlyCo2SavedKg} kg/mo
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={preferSimulation}
                onChange={(e) => onToggleSimulation(e.target.checked)}
                className="h-4 w-4 rounded accent-[#1E3A8A]"
              />
              <Wind className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Offline Simulation
            </label>

            <AppButton
              type="submit"
              variant="primary"
              size="md"
              disabled={isGenerating}
              className="sm:min-w-[220px]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {isGenerating
                ? "Generating Plan..."
                : form.mode === "community"
                  ? "Generate Community Smog Plan"
                  : "Generate Family Smog Plan"}
            </AppButton>
          </div>
        </div>
      </AppCard>
    </form>
  );
}
