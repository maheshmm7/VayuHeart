"use client";

import React from "react";
import {
  BarChart3,
  Building2,
  Clock,
  Home,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { VayuHearthBrand } from "@/components/brand/VayuHearthLogo";
import { AppButton } from "@/components/ui/Primitives";
import type { ScopeMode } from "@/lib/schemas";

export type StudioViewId = "setup" | "routine" | "indoor" | "impact" | "community";

interface StudioSidebarProps {
  activeView: StudioViewId;
  onSelectView: (view: StudioViewId) => void;
  hasPlan: boolean;
  isBusy: boolean;
  city: string;
  aqiValue: number;
  mode: ScopeMode;
  onSelectPreset: (preset: "delhi_family" | "school_community") => void;
}

const NAV_ITEMS: Array<{
  id: StudioViewId;
  label: string;
  requiresPlan?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "setup", label: "Context & Setup", icon: SlidersHorizontal },
  { id: "routine", label: "Daily Routine", requiresPlan: true, icon: Clock },
  { id: "indoor", label: "Indoor Hacks", requiresPlan: true, icon: ShieldCheck },
  { id: "impact", label: "Swaps & Impact", requiresPlan: true, icon: BarChart3 },
  { id: "community", label: "Community Pact", requiresPlan: true, icon: Users },
];

const AQI_SCALE = [
  { range: "0–100", label: "Moderate", dot: "bg-amber-400" },
  { range: "101–200", label: "Unhealthy", dot: "bg-orange-500" },
  { range: "201–300", label: "Very Unhealthy", dot: "bg-red-600" },
  { range: "301+", label: "Severe / Hazard", dot: "bg-purple-700" },
];

/**
 * Balanced Swiss Studio navigation rail:
 * Brand -> 5 Studio Views -> Quick Demo Scenarios -> AQI Reference Legend -> Persistence Status.
 */
export function StudioSidebar({
  activeView,
  onSelectView,
  hasPlan,
  isBusy,
  city,
  aqiValue,
  onSelectPreset,
}: StudioSidebarProps) {
  const hasCity = city.trim().length >= 2;

  return (
    <aside className="flex shrink-0 flex-col justify-between border-b border-slate-200 bg-white lg:w-[252px] lg:border-b-0 lg:border-r">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <VayuHearthBrand size="sm" animated={isBusy} />
          <span className="font-mono-metric rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-800 lg:hidden">
            {hasCity ? `AQI ${aqiValue}` : "AQI --"}
          </span>
        </div>

        <nav
          aria-label="Studio workspace views"
          role="tablist"
          className="flex gap-1.5 overflow-x-auto px-3 py-2.5 lg:flex-col lg:gap-1 lg:p-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectView(item.id)}
                className={`vh-press flex h-9 shrink-0 items-center justify-between gap-2 rounded-[10px] px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] lg:h-10 lg:w-full ${
                  active
                    ? "bg-[#1E3A8A] text-white"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.requiresPlan && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      hasPlan
                        ? active
                          ? "bg-orange-300"
                          : "bg-emerald-500"
                        : active
                          ? "bg-white/30"
                          : "bg-slate-300"
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden space-y-2 border-t border-slate-200 p-3.5 lg:block">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Quick Demo Scenarios
          </p>
          <AppButton
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => onSelectPreset("delhi_family")}
            className="w-full justify-start"
          >
            <Home className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
            Delhi Family (AQI 360)
          </AppButton>
          <AppButton
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => onSelectPreset("school_community")}
            className="w-full justify-start"
          >
            <Building2 className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            Apartment &amp; School (AQI 280)
          </AppButton>
        </div>

        <div className="hidden space-y-2 border-t border-slate-200 p-3.5 lg:block">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Winter AQI Reference
          </p>
          <ul className="space-y-1.5 text-[11px] text-slate-600">
            {AQI_SCALE.map((band) => (
              <li key={band.range} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${band.dot}`} aria-hidden="true" />
                  {band.label}
                </span>
                <span className="font-mono-metric font-medium text-slate-500">{band.range}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="hidden border-t border-slate-200 px-3.5 pb-12 pt-3 lg:block">
        <div
          className={`rounded-[10px] border px-3 py-2 text-[11px] font-medium ${
            hasPlan
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          {hasPlan ? "Saved locally across refresh" : "Auto-save ready for your plan"}
        </div>
      </div>
    </aside>
  );
}
