"use client";

import React, { useEffect, useRef } from "react";
import { ShieldAlert, X } from "lucide-react";
import { AppButton } from "@/components/ui/Primitives";
import { VAYUHEARTH_DISCLAIMER } from "@/lib/promptBuilder";

interface TermsPrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Accessible Terms of Use, Privacy, and Safety Disclaimer modal for client handover
 * and deployment compliance without adding vertical scroll to the workspace.
 */
export function TermsPrivacyModal({ open, onClose }: TermsPrivacyModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vh-terms-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[14px] border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <h2 id="vh-terms-title" className="font-heading text-base font-bold text-slate-900">
              Terms of Use, Privacy &amp; Safety Notice
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close terms and privacy dialog"
            onClick={onClose}
            className="vh-press flex h-8 w-8 items-center justify-center rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
          <section>
            <h3 className="font-heading font-bold text-slate-900">
              1. Informational &amp; Non-Advisory Terms
            </h3>
            <p className="mt-1">{VAYUHEARTH_DISCLAIMER}</p>
          </section>

          <section>
            <h3 className="font-heading font-bold text-slate-900">
              2. Privacy &amp; Local Persistence
            </h3>
            <p className="mt-1">
              VayuHearth stores your city, lifestyle preferences, and generated action plan locally
              in your browser (<code className="rounded bg-slate-100 px-1">localStorage</code>) so
              refreshes preserve your session. No user accounts or personal databases are maintained
              on the server. When live AI or live AQI lookup is triggered, only your non-personal
              context or city query is sent server-side to Google Gemini or Open-Meteo.
            </p>
          </section>

          <section>
            <h3 className="font-heading font-bold text-slate-900">
              3. Impact Estimates &amp; Limitations
            </h3>
            <p className="mt-1">
              CO2e savings, indoor PM2.5 reductions, and community ripple numbers are conservative
              planning estimates based on standard urban emission assumptions and do not replace
              calibrated air-quality monitors or clinical evaluation.
            </p>
          </section>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-200 pt-3">
          <AppButton variant="primary" size="sm" onClick={onClose}>
            Understood
          </AppButton>
        </div>
      </div>
    </div>
  );
}
