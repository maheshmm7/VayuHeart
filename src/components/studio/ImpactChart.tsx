"use client";

import React from "react";
import { AppCard } from "@/components/ui/Primitives";
import type { ImpactCategoryComparison } from "@/lib/impactCalculator";

interface ImpactChartProps {
  items: ImpactCategoryComparison[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

/**
 * Swiss-styled accessible grouped horizontal bar chart comparing Baseline vs. Optimized
 * environmental impact across mobile and desktop screens.
 */
export function ImpactChart({
  items,
  title = "Baseline vs. VayuHearth Optimized Comparison",
  subtitle = "Category-level reductions computed directly from your commute, fuel, and sealing inputs.",
  compact = false,
}: ImpactChartProps) {
  return (
    <AppCard className={compact ? "p-3.5" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-xs font-bold text-slate-900 sm:text-sm">{title}</h3>
          {!compact && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs border border-slate-400 bg-slate-300" />
            Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#1E3A8A]" />
            Optimized
          </span>
        </div>
      </div>

      <div
        className={`${compact ? "mt-2.5" : "mt-3.5"} grid grid-cols-1 gap-3 md:grid-cols-3`}
        role="list"
        aria-label="Impact comparison metrics"
      >
        {items.map((item) => {
          const maxVal = Math.max(item.baselineScore, item.optimizedScore, 1);
          const baselineWidth = Math.round((item.baselineScore / maxVal) * 100);
          const optimizedWidth = Math.round((item.optimizedScore / maxVal) * 100);
          const deltaPct =
            item.baselineScore > 0
              ? Math.round(((item.baselineScore - item.optimizedScore) / item.baselineScore) * 100)
              : 0;

          return (
            <div
              key={item.category}
              role="listitem"
              className={`rounded-[10px] border border-slate-200 bg-slate-50/70 ${
                compact ? "p-2.5" : "p-3"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900">{item.category}</span>
                <span className="font-mono-metric font-bold text-[#1E3A8A]">
                  {deltaPct > 0 ? `-${deltaPct}%` : "0%"}
                </span>
              </div>

              <div className={`${compact ? "mt-1.5 space-y-1.5" : "mt-2.5 space-y-2"}`}>
                <div>
                  <div className="mb-0.5 flex justify-between text-[11px] text-slate-500">
                    <span>Baseline</span>
                    <span className="font-mono-metric font-medium text-slate-700">
                      {item.baselineScore} {item.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-slate-400 transition-[width] duration-300"
                      style={{ width: `${baselineWidth}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px] text-[#1E3A8A]">
                    <span className="font-semibold">Optimized</span>
                    <span className="font-mono-metric font-bold text-[#1E3A8A]">
                      {item.optimizedScore} {item.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                    <div
                      className="h-full rounded-full bg-[#1E3A8A] transition-[width] duration-300"
                      style={{ width: `${optimizedWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppCard>
  );
}
