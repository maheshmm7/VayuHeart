"use client";
import { useState } from "react";
import { Copy, Users } from "lucide-react";
import { AppButton } from "@/components/ui/Primitives";
import { projectCommunityRipple, type HouseholdImpactMetrics } from "@/lib/impactCalculator";
import type { ActionPlan } from "@/lib/schemas";
import { ContentDeck, type DeckPage } from "./ContentDeck";
export function buildCommunityBrief(bridge: ActionPlan["communityBridge"], metrics: HouseholdImpactMetrics, households: number): string {
  const projection = projectCommunityRipple(metrics, households);
  return `${bridge.actionTitle}\n${bridge.sharedSteps.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\nIllustrative scenario: ${projection.households} households adopting the same commute change. Approximately ${projection.monthlyCo2SavedKg} kg CO2e/month; ${projection.weeklySoloTripsRemoved} solo trips/week replaced. Assumes full participation, not measured outcomes. No health or local AQI improvement is quantified.\n${metrics.methodologyNote}`;
}
export function RippleSimulator({ impactMetrics, communityBridge, initialCommunityHouseholds, extraPages = [] }: { impactMetrics: HouseholdImpactMetrics; communityBridge: ActionPlan["communityBridge"]; initialCommunityHouseholds: number; extraPages?: DeckPage[] }) {
  const [households, setHouseholds] = useState(initialCommunityHouseholds);
  const [copyStatus, setCopyStatus] = useState("");
  const ripple = projectCommunityRipple(impactMetrics, households);
  const brief = buildCommunityBrief(communityBridge, impactMetrics, households);
  async function copy() {
    try { await navigator.clipboard.writeText(brief); setCopyStatus("Community brief copied."); }
    catch { setCopyStatus("Clipboard unavailable. Select and copy from the Brief sections."); }
  }
  return <ContentDeck label="Community details" pages={[{ title: "Participation", content: <section className="vh-card vh-community-hero"><Users size={24} aria-hidden="true" /><h2>Small changes. More people.</h2>
    <label htmlFor="vh-ripple-slider">Participating households: <strong>{ripple.households}</strong></label><input id="vh-ripple-slider" type="range" min={1} max={500} value={households} onChange={(e) => { setHouseholds(Number(e.target.value)); setCopyStatus(""); }} />
    <div className="vh-community-stats"><div><strong>{ripple.monthlyCo2SavedKg}</strong><span>kg CO2e / month</span></div><div><strong>{ripple.weeklySoloTripsRemoved}</strong><span>solo trips / week replaced</span></div></div><p className="vh-small">Assumes every household adopts the same commute change. Illustrative, not measured; household differences and shared journeys change totals.</p>
  </section> }, { title: "Shared actions", content: <section className="vh-card"><p className="vh-eyebrow">MAKE IT HAPPEN</p><h2>{communityBridge.actionTitle}</h2><p>{communityBridge.neighborPitch}</p><AppButton variant="outline" onClick={() => void copy()}><Copy size={17} aria-hidden="true" />Copy community brief</AppButton><p role="status">{copyStatus}</p></section> }, { title: "Brief: actions", content: <section className="vh-card"><h2>Community brief · actions</h2><p>{communityBridge.actionTitle}</p><ol>{communityBridge.sharedSteps.map((step) => <li key={step}>{step}</li>)}</ol></section> }, { title: "Brief: figures", content: <section className="vh-card"><h2>Community brief · figures</h2><p>Illustrative scenario: {ripple.households} households. Approximately {ripple.monthlyCo2SavedKg} kg CO2e/month; {ripple.weeklySoloTripsRemoved} solo trips/week replaced.</p><p>Assumes full participation, not measured outcomes. No health or local AQI improvement is quantified.</p></section> }, { title: "Brief: assumptions", content: <section className="vh-card"><h2>Community brief · assumptions</h2><p>{impactMetrics.methodologyNote}</p></section> }, ...extraPages]} />;
}
