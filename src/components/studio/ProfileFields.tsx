"use client";
import type { ReactNode } from "react";
import { AppInput, AppSelect } from "@/components/ui/Primitives";
import { COMMUTE_LABELS } from "@/lib/impactCalculator";
import type { PlanRequest, VulnerableGroup, SmogTrigger } from "@/lib/schemas";
import { ScopeSwitcher } from "./ScopeSwitcher";
export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) { return <div className="vh-field"><label id={`${id}-label`} htmlFor={id}>{label}</label>{children}</div>; }
const commuteOptions = Object.entries(COMMUTE_LABELS).map(([value, label]) => ({ value: value as PlanRequest["commuteMode"], label }));
export function ProfileFields({ form, change, step }: { step: number; form: PlanRequest; change: <K extends keyof PlanRequest>(key: K, value: PlanRequest[K]) => void }) {
  const vulnerable: [VulnerableGroup, string][] = [["children", "Children"], ["seniors", "Older people"], ["respiratory", "Respiratory conditions"], ["outdoor_workers", "Outdoor workers"]];
  const triggers: [SmogTrigger, string][] = [["school_traffic", "School traffic"], ["leaf_burning", "Leaf burning"], ["diesel_generators", "Generators"], ["construction_dust", "Construction dust"]];
  return <div className="vh-form-grid">
    {step === 0 && <section className="vh-card"><p className="vh-step">01 / PEOPLE</p><h3>{form.mode === "family" ? "Who needs a plan?" : "Who is taking part?"}</h3><ScopeSwitcher mode={form.mode} onChange={(mode) => change("mode", mode)} />
      {form.mode === "family" ? <Field id="vh-household-size" label="Household members"><AppInput id="vh-household-size" type="number" min={1} max={15} value={form.householdSize} onChange={(e) => change("householdSize", Number(e.target.value))} /></Field> : <>
        <Field id="vh-community-type" label="Community type"><AppSelect id="vh-community-type" value={form.communityType} options={[{ value: "apartment_rwa", label: "Housing society" }, { value: "school_zone", label: "School community" }, { value: "street_block", label: "Neighbourhood" }, { value: "workplace_hub", label: "Workplace" }]} onChange={(v) => change("communityType", v)} /></Field>
        <Field id="vh-community-count" label="Participating households"><AppInput id="vh-community-count" type="number" min={2} max={500} value={form.communityHouseholds} onChange={(e) => change("communityHouseholds", Number(e.target.value))} /></Field>
      </>}
    </section>}
    {step === 1 && <section className="vh-card"><p className="vh-step">02 / TRAVEL</p><h3>A change you can make</h3>
      <Field id="vh-commute" label="Current commute"><AppSelect id="vh-commute" value={form.commuteMode} options={commuteOptions} onChange={(v) => change("commuteMode", v)} /></Field>
      <Field id="vh-commute-km" label="Daily round-trip distance (km)"><AppInput id="vh-commute-km" type="number" min={0} max={150} value={form.dailyCommuteKm} onChange={(e) => change("dailyCommuteKm", Number(e.target.value))} /></Field>
      <Field id="vh-target" label="Alternative available to you"><AppSelect id="vh-target" value={form.targetCommuteMode ?? "public_transit"} options={commuteOptions} onChange={(v) => change("targetCommuteMode", v)} /></Field>
      <Field id="vh-days" label="Replacement days per week (0–5)"><AppInput id="vh-days" type="number" min={0} max={5} value={form.swapDaysPerWeek ?? 3} onChange={(e) => change("swapDaysPerWeek", Number(e.target.value))} /></Field>
    </section>}
    {step === 2 && <section className="vh-card"><p className="vh-step">03 / HOME</p><h3>Make it practical</h3>
      <Field id="vh-energy" label="Cooking or backup energy"><AppSelect id="vh-energy" value={form.energySource} options={[{ value: "gas_stove", label: "Gas / LPG" }, { value: "biomass_wood", label: "Wood / biomass" }, { value: "electric_induction", label: "Electric / induction" }, { value: "diesel_backup", label: "Diesel backup" }]} onChange={(v) => change("energySource", v)} /></Field>
      <Field id="vh-ventilation" label="Home filtration and windows"><AppSelect id="vh-ventilation" value={form.ventilation} options={[{ value: "leaky_windows", label: "Draughty windows" }, { value: "standard_sealed", label: "Standard sealed home" }, { value: "hepa_equipped", label: "HEPA purifier available" }]} onChange={(v) => change("ventilation", v)} /></Field>
      <Field id="vh-budget" label="Budget for changes"><AppSelect id="vh-budget" value={form.budget ?? "free"} options={[{ value: "free", label: "Free actions first" }, { value: "low_cost", label: "Small purchases possible" }, { value: "equipment", label: "Equipment considered" }]} onChange={(v) => change("budget", v)} /></Field>
    </section>}
    {step === 3 && <section className="vh-card"><h3>People needing extra consideration</h3><fieldset><legend>Select all that apply</legend><div className="vh-checkboxes">{vulnerable.map(([id, label]) => <label key={id}><input type="checkbox" checked={form.vulnerableGroups.includes(id)} onChange={() => change("vulnerableGroups", form.vulnerableGroups.includes(id) ? form.vulnerableGroups.filter((v) => v !== id) : [...form.vulnerableGroups, id])} />{label}</label>)}</div></fieldset>{form.mode === "community" && <fieldset><legend>Local pollution sources</legend><div className="vh-checkboxes">{triggers.map(([id, label]) => <label key={id}><input type="checkbox" checked={form.smogTriggers.includes(id)} onChange={() => change("smogTriggers", form.smogTriggers.includes(id) ? form.smogTriggers.filter((v) => v !== id) : [...form.smogTriggers, id])} />{label}</label>)}</div></fieldset>}</section>}
    {step === 4 && <section className="vh-card"><h3>Fit the plan to your day</h3><Field id="vh-notes" label="Schedule or constraints (optional)"><textarea className="vh-input" id="vh-notes" maxLength={240} rows={3} value={form.customNotes} onChange={(e) => change("customNotes", e.target.value)} placeholder="For example: school run at 7:45; no metro nearby." /></Field>
      <p className="vh-muted">Avoid names, addresses or medical details. These inputs are sent to Google when AI is available.</p>
    </section>}
  </div>;
}
