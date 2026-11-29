"use client";
import { getAqiSeverity } from "@/lib/sanitize";
import type { AqiReading } from "@/lib/airQuality";
export function AirStatusCard({ city, reading, loading, message }: { city: string; reading: AqiReading | null; loading: boolean; message: string | null }) {
  const value = reading?.usAqi;
  const severity = value === undefined ? null : getAqiSeverity(value);
  return <section className={`vh-air-card vh-aqi-${severity?.band ?? "neutral"}`} aria-label="Outdoor air conditions">
    <div><p className="vh-eyebrow">MODELLED OUTDOOR CONDITIONS</p>
      <h2>{reading?.resolvedName ?? (city || "Your air, in context")}</h2>
      <p>Open-Meteo / CAMS estimates · US AQI scale</p>
      <p className="vh-air-detail" role="status">{loading ? "Checking air conditions…" : message ?? (reading ? `Data: ${new Date(reading.dataTime!).toLocaleString("en-GB")} · PM2.5 ${reading.pm25 ?? "unavailable"}${reading.pm25 !== null ? " µg/m³" : ""}` : city ? "Getting the current modelled reading…" : "Select a place to check modelled conditions. No reading yet.")}</p>
    </div>
    <div className={`vh-air-number ${value === undefined ? "vh-air-empty" : ""}`}>
      {value === undefined ? <><strong aria-hidden="true">–</strong><span className="vh-air-state">Awaiting reading</span></> : <><strong>{value}</strong><span>US AQI</span>{severity && <span className="vh-risk-label" style={{ color: severity.colour }}>{severity.label}</span>}</>}
    </div>
  </section>;
}
