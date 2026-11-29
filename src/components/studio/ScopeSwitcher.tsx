"use client";
import type { ScopeMode } from "@/lib/schemas";
export function ScopeSwitcher({ mode, onChange }: { mode: ScopeMode; onChange: (mode: ScopeMode) => void }) {
  return <fieldset className="vh-scope"><legend className="vh-eyebrow">Who are you planning for?</legend>
    {(["family", "community"] as const).map((value) => <label key={value} className={mode === value ? "selected" : ""}>
      <input type="radio" name="scope" value={value} checked={mode === value} onChange={() => onChange(value)} />
      {value === "family" ? "Family Mode" : "Community Mode"}
    </label>)}
  </fieldset>;
}
