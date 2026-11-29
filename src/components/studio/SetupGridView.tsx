"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { AppButton, AppInput, AppSelect } from "@/components/ui/Primitives";
import { COMMUTE_LABELS } from "@/lib/impactCalculator";
import type { PlanRequest } from "@/lib/schemas";
import { Field } from "./ProfileFields";
import { ScopeSwitcher } from "./ScopeSwitcher";
import { LocationSearch } from "./LocationSearch";

const commuteOptions = Object.entries(COMMUTE_LABELS).map(([value, label]) => ({ value: value as PlanRequest["commuteMode"], label }));

export function SetupGridView({ form, onChange, onSubmit, onLookupAqi, isGenerating, isLookingUpAqi, hasCurrentReading, error, airSummary }: {
  form: PlanRequest; onChange: (next: PlanRequest) => void; onSubmit: () => void; onLookupAqi: () => void;
  isGenerating: boolean; isLookingUpAqi: boolean; hasCurrentReading: boolean;
  error: string | null; airSummary: ReactNode;
}) {
  const errorRef = useRef<HTMLDivElement>(null);
  const optionsDialog = useRef<HTMLDialogElement>(null);
  const optionsTrigger = useRef<HTMLButtonElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [draftDirty, setDraftDirty] = useState(false);
  const locationReady = Boolean(form.locationId) && !draftDirty;
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => { if (optionsOpen) { const current = optionsDialog.current; current?.showModal(); return () => current?.close(); } }, [optionsOpen]);
  const closeOptions = () => { setOptionsOpen(false); optionsTrigger.current?.focus(); };
  const change = <K extends keyof PlanRequest>(key: K, value: PlanRequest[K]) => onChange({ ...form, [key]: value });
  return <><form noValidate onSubmit={(event) => { event.preventDefault(); if (locationReady) onSubmit(); }} className="vh-setup" aria-label="Clean-air plan details">
    {error && <div ref={errorRef} tabIndex={-1} role="alert" className="vh-error">{error}</div>}
    <div className="vh-workspace">
      <div className="vh-form-panel">
        <div className="vh-form-intro"><span className="vh-eyebrow">01 / YOUR CONTEXT</span><h2>Make a plan that fits your day.</h2><p>Four essentials. We will turn them into practical choices for outside, home and travel.</p></div>
        <div className="vh-core-grid">
          <div className="vh-core-field vh-city-field"><Field id="vh-city" label="Search your place"><div className="vh-inline"><LocationSearch key={`${form.locationId ?? "none"}:${form.city}`} value={form.city} locationId={form.locationId} onDraftChange={() => setDraftDirty(true)} onSelect={(place) => { onChange({ ...form, city: place.label, locationId: place.id }); setDraftDirty(false); }} /><AppButton variant="outline" disabled={isLookingUpAqi || !locationReady} onClick={onLookupAqi} aria-label="Refresh air data"><RefreshCw size={18} aria-hidden="true" /></AppButton></div></Field></div>
          <div className="vh-core-field"><ScopeSwitcher mode={form.mode} onChange={(mode) => change("mode", mode)} /></div>
          <div className="vh-core-field"><Field id="vh-commute" label="How do you usually travel?"><AppSelect id="vh-commute" value={form.commuteMode} options={commuteOptions} onChange={(v) => change("commuteMode", v)} /></Field></div>
          <div className="vh-core-field"><Field id="vh-ventilation" label="What is your home like?"><AppSelect id="vh-ventilation" value={form.ventilation} options={[{ value: "leaky_windows", label: "Draughty windows" }, { value: "standard_sealed", label: "Standard windows" }, { value: "hepa_equipped", label: "HEPA purifier available" }]} onChange={(v) => change("ventilation", v)} /></Field></div>
        </div>
        <button ref={optionsTrigger} type="button" className="vh-options-trigger" onClick={() => setOptionsOpen(true)}><span>＋ Personalise further</span><span>Optional details</span></button>
      </div>
      <div className="vh-air-hero">{locationReady ? airSummary : <section className="vh-air-card" aria-label="Outdoor air conditions"><div><p className="vh-eyebrow">MODELLED OUTDOOR CONDITIONS</p><h2>Select a place</h2><p>Choose a suggested city, town or village to see its modelled US AQI.</p></div><div className="vh-air-number vh-air-empty"><strong aria-hidden="true">–</strong><span className="vh-air-state">Awaiting selection</span></div></section>}</div>
    </div>
    <div className="vh-submit-row"><span>Local conditions + your routine → a usable plan</span><AppButton type="submit" disabled={isGenerating || isLookingUpAqi || !locationReady || !hasCurrentReading}>{isGenerating ? "Preparing your plan…" : "Create my clean-air plan"}<ArrowRight size={18} aria-hidden="true" /></AppButton></div>
  </form>
  {optionsOpen && <dialog ref={optionsDialog} className="vh-options-dialog" aria-labelledby="vh-options-title" onCancel={(event) => { event.preventDefault(); closeOptions(); }}><div className="vh-options-head"><div><p className="vh-eyebrow">OPTIONAL DETAILS</p><h2 id="vh-options-title">Make the plan yours.</h2><p>Adjust only what matters to your household or community.</p></div><AppButton variant="outline" onClick={closeOptions}>Done</AppButton></div><div className="vh-personalise-grid">
          {form.mode === "family" ? <Field id="vh-household-size" label="Household members"><AppInput id="vh-household-size" type="number" min={1} max={15} value={form.householdSize} onChange={(e) => change("householdSize", Number(e.target.value))} /></Field> : <Field id="vh-community-count" label="Participating households"><AppInput id="vh-community-count" type="number" min={2} max={500} value={form.communityHouseholds} onChange={(e) => change("communityHouseholds", Number(e.target.value))} /></Field>}
          <Field id="vh-target" label="A travel alternative you can use"><AppSelect id="vh-target" value={form.targetCommuteMode ?? "public_transit"} options={commuteOptions} onChange={(v) => change("targetCommuteMode", v)} /></Field>
          <Field id="vh-commute-km" label="Daily return journey (km)"><AppInput id="vh-commute-km" type="number" min={0} max={150} value={form.dailyCommuteKm} onChange={(e) => change("dailyCommuteKm", Number(e.target.value))} /></Field>
          <Field id="vh-days" label="Days you could swap each week"><AppInput id="vh-days" type="number" min={0} max={5} value={form.swapDaysPerWeek ?? 3} onChange={(e) => change("swapDaysPerWeek", Number(e.target.value))} /></Field>
          <Field id="vh-notes" label="Timing or access needs"><textarea className="vh-input" id="vh-notes" maxLength={240} rows={2} value={form.customNotes} onChange={(e) => change("customNotes", e.target.value)} placeholder="e.g. school run at 7:45; no nearby bus" /></Field>
          <p className="vh-muted">Avoid names, addresses and medical details in your notes.</p>
        </div></dialog>}</>;
}
