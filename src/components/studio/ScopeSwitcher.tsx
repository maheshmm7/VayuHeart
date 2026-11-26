"use client";

import React from "react";
import { Building2, Home } from "lucide-react";
import type { ScopeMode } from "@/lib/schemas";

interface ScopeSwitcherProps {
  mode: ScopeMode;
  onChange: (mode: ScopeMode) => void;
}

/**
 * Uniform segmented Family vs. Community switcher (h-10 tabs, 10px radius).
 */
export function ScopeSwitcher({ mode, onChange }: ScopeSwitcherProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(mode === "family" ? "community" : "family");
    }
  };

  return (
    <div>
      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Planning Scope
      </span>
      <div
        role="tablist"
        aria-label="Choose planning scope"
        onKeyDown={handleKeyDown}
        className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-[10px] border border-slate-200 bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "family"}
          onClick={() => onChange("family")}
          className={`vh-press flex h-9 items-center justify-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
            mode === "family"
              ? "bg-white text-[#1E3A8A] shadow-xs ring-1 ring-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          Family Mode
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "community"}
          onClick={() => onChange("community")}
          className={`vh-press flex h-9 items-center justify-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
            mode === "community"
              ? "bg-white text-[#1E3A8A] shadow-xs ring-1 ring-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          Community Mode
        </button>
      </div>
    </div>
  );
}
