"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, Trees, Users } from "lucide-react";
import { AppButton, AppCard } from "@/components/ui/Primitives";
import {
  projectCommunityRipple,
  type HouseholdImpactMetrics,
} from "@/lib/impactCalculator";
import type { ActionPlan, ScopeMode } from "@/lib/schemas";

interface RippleSimulatorProps {
  impactMetrics: HouseholdImpactMetrics;
  communityBridge: ActionPlan["communityBridge"];
  mode: ScopeMode;
  initialCommunityHouseholds: number;
}

/**
 * Interactive Family-to-Community Ripple Simulator scaling verified household savings
 * across participating neighbors and generating a copyable community notice.
 */
export function RippleSimulator({
  impactMetrics,
  communityBridge,
  mode,
  initialCommunityHouseholds,
}: RippleSimulatorProps) {
  const scopeKey = `${mode}:${initialCommunityHouseholds}`;
  const defaultHouseholds = mode === "community" ? initialCommunityHouseholds : 20;
  const [override, setOverride] = useState<{ scopeKey: string; count: number } | null>(null);
  const rippleHouseholds =
    override && override.scopeKey === scopeKey ? override.count : defaultHouseholds;
  const [copiedBrief, setCopiedBrief] = useState(false);

  const rippleMetrics = useMemo(
    () => projectCommunityRipple(impactMetrics, rippleHouseholds),
    [impactMetrics, rippleHouseholds],
  );

  const handleCopyBrief = async () => {
    const brief = [
      `VayuHearth Action Brief: ${communityBridge.actionTitle}`,
      communityBridge.neighborPitch,
      "",
      "Shared Neighborhood Actions:",
      ...communityBridge.sharedSteps.map((step, idx) => `${idx + 1}. ${step}`),
      "",
      `Projected Monthly Impact (${rippleMetrics.households} households): ~${rippleMetrics.monthlyCo2SavedKg} kg CO2e saved, ${rippleMetrics.weeklySoloTripsRemoved} solo trips/week avoided.`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(brief);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      setCopiedBrief(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section className="rounded-[14px] border border-[#1E3A8A] bg-[#1E3A8A] p-5 text-white lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold">
              Community Ripple Simulator
            </h3>
            <p className="text-xs text-blue-100">
              Model collective winter impact as neighbors adopt the same swaps.
            </p>
          </div>
          <span className="font-mono-metric rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold text-orange-200">
            {rippleMetrics.households}{" "}
            {rippleMetrics.households === 1 ? "Household" : "Households"}
          </span>
        </div>

        <div className="mt-4">
          <label
            htmlFor="vh-ripple-slider"
            className="flex justify-between text-xs text-blue-100"
          >
            <span>Scale participating households:</span>
            <span className="font-mono-metric font-bold text-white">
              {rippleMetrics.households} families
            </span>
          </label>
          <input
            id="vh-ripple-slider"
            type="range"
            min={1}
            max={200}
            value={rippleHouseholds}
            onChange={(e) =>
              setOverride({ scopeKey, count: Number(e.target.value) })
            }
            className="mt-1.5 w-full cursor-pointer accent-[#EA580C]"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-[10px] bg-white/10 p-3">
            <p className="text-[11px] text-blue-100">Monthly CO2e</p>
            <p className="font-mono-metric mt-1 text-base font-bold">
              {rippleMetrics.monthlyCo2SavedKg} kg
            </p>
          </div>
          <div className="rounded-[10px] bg-white/10 p-3">
            <p className="text-[11px] text-blue-100">Indoor PM2.5</p>
            <p className="font-mono-metric mt-1 text-base font-bold">
              -{impactMetrics.indoorExposureDropPct}%
            </p>
          </div>
          <div className="rounded-[10px] bg-white/10 p-3">
            <p className="text-[11px] text-blue-100">Trips Cut / Wk</p>
            <p className="font-mono-metric mt-1 text-base font-bold">
              {rippleMetrics.weeklySoloTripsRemoved}
            </p>
          </div>
          <div className="rounded-[10px] bg-white/10 p-3">
            <p className="flex items-center gap-1 text-[11px] text-blue-100">
              <Trees className="h-3 w-3" aria-hidden="true" /> Trees Eq.
            </p>
            <p className="font-mono-metric mt-1 text-base font-bold">
              {rippleMetrics.equivalentTreesMonth}
            </p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-blue-100/80">{impactMetrics.methodologyNote}</p>
      </section>

      <AppCard className="flex flex-col justify-between gap-4 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              {communityBridge.actionTitle}
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700">
            {communityBridge.neighborPitch}
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
            {communityBridge.sharedSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
        </div>

        <AppButton variant="outline" size="md" onClick={handleCopyBrief} className="w-full">
          {copiedBrief ? (
            <>
              <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Copied Community Brief
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy Community Brief
            </>
          )}
        </AppButton>
      </AppCard>
    </div>
  );
}
