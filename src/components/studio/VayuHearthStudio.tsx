"use client";
import "./atmosphere.css";
import { useState } from "react";
import { ArrowUpRight, Leaf, RotateCcw } from "lucide-react";
import { usePlanner } from "@/hooks/usePlanner";
import { useAirQuality } from "@/hooks/useAirQuality";
import { AppButton } from "@/components/ui/Primitives";
import { SetupGridView } from "./SetupGridView";
import { PlanResultsViews } from "./PlanResultsViews";
import { TermsPrivacyModal } from "./TermsPrivacyModal";
import { AirStatusCard } from "./AirStatusCard";
import { getAqiSeverity } from "@/lib/sanitize";
export function VayuHearthStudio() {
  const planner = usePlanner();
  const air = useAirQuality(planner.form.city, planner.form.locationId);
  const [privacy, setPrivacy] = useState(false);
  const activeAqi = planner.view !== "setup" && planner.result ? planner.activePayload.aqiValue : air.reading?.usAqi;
  const aqiBand = activeAqi === undefined ? "neutral" : getAqiSeverity(activeAqi).band;
  const changed = planner.result && Object.keys(planner.form).some((key) => {
    if (key === "aqiSource" || key === "aqiValue") return false;
    const field = key as keyof typeof planner.form;
    return JSON.stringify(planner.form[field]) !== JSON.stringify(planner.activePayload[field]);
  });
  return <div className="vh-viewport"><div className={`vh-shell vh-aqi-${aqiBand}`}>
    <header className="vh-topbar"><button type="button" className="vh-logo" onClick={() => planner.setView("setup")} aria-label="VayuHearth: edit plan"><span className="vh-logo-mark"><Leaf size={22} aria-hidden="true" /></span><span>Vayu<span>Hearth</span></span></button><span className="vh-topbar-line">LIVE BETTER WITH THE AIR AROUND YOU</span><div className="vh-topbar-actions">{planner.result && <AppButton variant="outline" size="sm" onClick={() => planner.setView("setup")}>Edit plan</AppButton>}<button type="button" onClick={() => setPrivacy(true)}>Privacy & sources <ArrowUpRight size={14} aria-hidden="true" /></button>{(planner.result || planner.form.city) && <button type="button" onClick={planner.reset} aria-label="Reset saved profile and plan"><RotateCcw size={16} aria-hidden="true" /><span>Reset</span></button>}</div></header>
    <main id="main-workspace" tabIndex={-1} className="vh-stage"><div className="vh-heading"><div><span className="vh-eyebrow">VAYUHEARTH / CLEAN AIR, EVERY DAY</span><h1>{planner.view === "setup" ? "Read the air. Reclaim your day." : "Your day, reimagined for the air."}</h1></div><p>{planner.view === "setup" ? "A practical clean-air guide for families and communities." : "Small, realistic choices that protect your routine and reduce emissions."}</p></div>
      {planner.view === "setup" ? <SetupGridView airSummary={<AirStatusCard city={planner.form.city} reading={air.reading} loading={air.loading} message={air.message} />} form={planner.form} onChange={planner.setForm} onSubmit={() => void planner.generate(planner.form, air.reading)} onLookupAqi={() => void air.refresh()} isGenerating={planner.busy} isLookingUpAqi={air.loading} hasCurrentReading={Boolean(air.reading)} error={planner.error} /> : <>{changed && <p className="vh-change-note">Your details have changed. Create the plan again to apply them.</p>}<PlanResultsViews view={planner.view} result={planner.result} payload={planner.activePayload} busy={planner.busy} error={planner.error} generatedAt={planner.generatedAt} onEdit={() => planner.setView("setup")} onSelectView={planner.setView} /></>}
    </main><footer className="vh-bottom">General information · Follow official local air-quality advice.<span>Modelled air: Open-Meteo / CAMS</span></footer>
  </div><TermsPrivacyModal open={privacy} onClose={() => setPrivacy(false)} /></div>;
}
