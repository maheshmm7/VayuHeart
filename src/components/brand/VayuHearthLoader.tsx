"use client";

import React, { useEffect, useState } from "react";
import { VayuHearthLogo } from "./VayuHearthLogo";

interface VayuHearthLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  steps?: string[];
}

/**
 * Minimalist Swiss Studio loader displaying the animated VayuHearth logo
 * during initial site loads, route transitions, and AI plan generation.
 */
export function VayuHearthLoader({
  label = "Loading VayuHearth...",
  sublabel = "Preparing clean-air guidance for families and communities",
  fullScreen = false,
  steps,
}: VayuHearthLoaderProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!steps || steps.length <= 1) return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => clearInterval(timer);
  }, [steps]);

  const wrapperClass = fullScreen
    ? "fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8FAFC]/95 backdrop-blur-sm px-6 text-center"
    : "flex h-full min-h-[340px] flex-col items-center justify-center rounded-[14px] border border-slate-200 bg-white px-6 py-10 text-center";

  const activeStepText = steps && steps.length > 0 ? steps[stepIndex] : null;

  return (
    <div role="status" aria-live="polite" aria-busy="true" className={wrapperClass}>
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="vh-animate-ring absolute h-24 w-24 rounded-2xl border-2 border-[#1E3A8A]/25"
        />
        <VayuHearthLogo size={76} animated className="relative z-10" />
      </div>

      <div className="mt-5 space-y-1.5">
        <p className="font-heading text-xl font-bold tracking-tight text-slate-900">
          Vayu<span className="text-[#EA580C]">Hearth</span>
        </p>
        <p className="text-sm font-semibold text-[#1E3A8A]">{label}</p>
        <p className="mx-auto max-w-sm text-xs text-slate-600">{activeStepText ?? sublabel}</p>
      </div>

      {steps && steps.length > 1 && (
        <div
          className="mt-4 flex items-center gap-2"
          aria-label={`Step ${stepIndex + 1} of ${steps.length}`}
        >
          {steps.map((step, idx) => (
            <span
              key={step}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                idx <= stepIndex ? "w-7 bg-[#1E3A8A]" : "w-3 bg-slate-200"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
