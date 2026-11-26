"use client";

import React from "react";
import {
  AlertTriangle,
  Clock,
  Leaf,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { VayuHearthLoader } from "@/components/brand/VayuHearthLoader";
import { AppButton, AppCard } from "@/components/ui/Primitives";
import type {
  HouseholdImpactMetrics,
  ImpactCategoryComparison,
} from "@/lib/impactCalculator";
import type { ActionPlan, ScopeMode } from "@/lib/schemas";
import { ImpactChart } from "./ImpactChart";
import { RippleSimulator } from "./RippleSimulator";
import type { StudioViewId } from "./StudioSidebar";

interface PlanResultsViewsProps {
  activeView: Exclude<StudioViewId, "setup">;
  plan: ActionPlan | null;
  impactMetrics: HouseholdImpactMetrics | null;
  comparisonItems: ImpactCategoryComparison[] | null;
  source: "gemini" | "simulation" | null;
  fallbackReason?: string | null;
  mode: ScopeMode;
  initialCommunityHouseholds: number;
  isLoading: boolean;
  errorMessage: string | null;
  onBackToSetup: () => void;
  onGenerateNow: () => void;
}

const GENERATION_STEPS = [
  "Step 1 of 3: Computing baseline emissions & winter inversion risk...",
  "Step 2 of 3: Tailoring routines, indoor hacks & sustainable swaps...",
  "Step 3 of 3: Validating recommendations & direct impact metrics...",
];

/**
 * Renders one focused single-screen results view (`routine`, `indoor`, `impact`,
 * or `community`) so users never encounter nested scrollbars or long vertical walls.
 */
export function PlanResultsViews({
  activeView,
  plan,
  impactMetrics,
  comparisonItems,
  source,
  fallbackReason,
  mode,
  initialCommunityHouseholds,
  isLoading,
  errorMessage,
  onBackToSetup,
  onGenerateNow,
}: PlanResultsViewsProps) {
  if (isLoading) {
    return (
      <VayuHearthLoader
        label="Crafting your tailored winter smog plan..."
        steps={GENERATION_STEPS}
      />
    );
  }

  if (errorMessage) {
    return (
      <AppCard className="border-red-300 bg-red-50/50">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Could not generate plan
            </h2>
            <p className="text-sm text-slate-700">{errorMessage}</p>
            <AppButton variant="outline" size="sm" onClick={onBackToSetup}>
              Review Context &amp; Setup
            </AppButton>
          </div>
        </div>
      </AppCard>
    );
  }

  if (!plan || !impactMetrics || !comparisonItems) {
    return (
      <AppCard className="flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-blue-50 text-[#1E3A8A]">
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">
          No Action Plan Generated Yet
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
          Enter your city and household or community details in Context &amp; Setup, then generate
          your tailored winter smog plan.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <AppButton variant="primary" size="md" onClick={onGenerateNow}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate From Current Setup
          </AppButton>
          <AppButton variant="outline" size="md" onClick={onBackToSetup}>
            Go to Context &amp; Setup
          </AppButton>
        </div>
      </AppCard>
    );
  }

  return (
    <div className="space-y-4" aria-live="polite">
      {/* Compact Plan Banner */}
      <AppCard className="bg-slate-50/60 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-bold text-slate-900 sm:text-base">
            {plan.headline}
          </h2>

          <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            {mode} playbook
          </span>
        </div>

        {source === "simulation" && fallbackReason && (
          <p className="mt-2 rounded-[8px] border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] text-[#9A3412]">
            {fallbackReason}
          </p>
        )}
      </AppCard>

      {activeView === "routine" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <AppCard className="md:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Smog Risk Summary
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{plan.riskSummary}</p>
            </AppCard>
            <AppCard className="border-emerald-200 bg-emerald-50/50 md:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
                Best Outdoor Window
              </p>
              <p className="font-mono-metric mt-1 text-xs font-bold text-emerald-950">
                {plan.airQualityWindow.bestOutdoorWindow}
              </p>
            </AppCard>
            <AppCard className="border-red-200 bg-red-50/50 md:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-red-900">
                Peak Inversion (Avoid)
              </p>
              <p className="font-mono-metric mt-1 text-xs font-bold text-red-950">
                {plan.airQualityWindow.avoidWindow}
              </p>
            </AppCard>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {plan.dailyRoutine.map((item, idx) => (
              <AppCard key={`${item.timeBlock}-${idx}`} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-metric inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.timeBlock}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                      {item.modeTag}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-heading text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{item.action}</p>
                </div>
                <p className="mt-2.5 rounded-[8px] bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-800">
                  Direct Impact: {item.impactWhy}
                </p>
              </AppCard>
            ))}
          </div>
        </div>
      )}

      {activeView === "indoor" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {plan.indoorHacks.map((hack, idx) => (
              <AppCard key={`${hack.title}-${idx}`} className="flex flex-col justify-between">
                <div>
                  <span className="inline-block rounded-md bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#C2410C] ring-1 ring-orange-200">
                    {hack.effortLevel}
                  </span>
                  <h3 className="mt-2.5 flex items-center gap-1.5 font-heading text-sm font-bold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
                    {hack.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{hack.steps}</p>
                </div>
                <p className="mt-3 border-t border-slate-200 pt-2.5 text-xs font-semibold text-[#1E3A8A]">
                  {hack.pm25Effect}
                </p>
              </AppCard>
            ))}
          </div>

          <AppCard className="bg-slate-50/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Winter Inversion &amp; Safety Guidance
            </p>
            <p className="mt-1 text-xs text-slate-700">{plan.airQualityWindow.inversionNote}</p>
            <p className="mt-1.5 text-xs font-medium text-slate-900">{plan.safetyNotice}</p>
          </AppCard>
        </div>
      )}

      {activeView === "impact" && (
        <div className="space-y-3.5">
          <ImpactChart items={comparisonItems} />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {plan.sustainableAlternatives.map((alt, idx) => (
              <AppCard key={`${alt.currentHabit}-${idx}`} className="flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                    <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    Sustainable Swap
                  </div>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">Replace:</span> {alt.currentHabit}
                  </p>
                  <p className="text-sm font-bold text-slate-900">{alt.suggestedSwap}</p>
                  <p className="text-xs leading-relaxed text-slate-700">{alt.feasibilityTip}</p>
                </div>
                <p className="mt-3 border-t border-slate-200 pt-2 text-xs font-semibold text-[#1E3A8A]">
                  {alt.directImpact}
                </p>
              </AppCard>
            ))}
          </div>
        </div>
      )}

      {activeView === "community" && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Users className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
            <span>Scale your choices across your apartment society, school zone, or street block</span>
          </div>
          <RippleSimulator
            impactMetrics={impactMetrics}
            communityBridge={plan.communityBridge}
            mode={mode}
            initialCommunityHouseholds={initialCommunityHouseholds}
          />
          <AppCard className="bg-slate-50/70 py-3">
            <p className="text-xs text-slate-700">
              <strong className="text-slate-900">Safety Note: </strong>
              {plan.safetyNotice}
            </p>
          </AppCard>
        </div>
      )}
    </div>
  );
}
