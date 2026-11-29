/** User text remains untrusted even after normalisation. */
export function sanitizeText(raw: string, maxLength = 120): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/(<<<|>>>|<\|im_start\|>|<\|im_end\|>|<\/?(?:USER_CONTEXT|SCENARIO_ESTIMATES|VERIFIED_METRICS)>)/gi, " ")
    .replace(/\s+/g, " ").trim().slice(0, maxLength);
}
export const AQI_BANDS = [
  { max: 50, band: "good", label: "Good", colour: "#166534", range: "0–50", advisory: "Air quality is generally satisfactory. Check local updates before changing your plans." },
  { max: 100, band: "moderate", label: "Moderate", colour: "#854d0e", range: "51–100", advisory: "Unusually sensitive people should consider reducing prolonged or heavy outdoor exertion." },
  { max: 150, band: "unhealthy_sensitive", label: "Unhealthy for sensitive groups", colour: "#9a3412", range: "101–150", advisory: "Sensitive groups should reduce prolonged or heavy outdoor exertion and follow local advisories." },
  { max: 200, band: "unhealthy", label: "Unhealthy", colour: "#b91c1c", range: "151–200", advisory: "Reduce prolonged or heavy outdoor exertion; sensitive groups should take additional precautions." },
  { max: 300, band: "very_unhealthy", label: "Very unhealthy", colour: "#7e22ce", range: "201–300", advisory: "Avoid prolonged or heavy outdoor exertion; follow local public-health guidance." },
  { max: Infinity, band: "severe", label: "Hazardous", colour: "#881337", range: "301+", advisory: "Avoid outdoor physical activity and follow local emergency air-quality advice." },
] as const;
export function getAqiSeverity(aqi: number) {
  const band = AQI_BANDS.find((item) => aqi <= item.max) ?? AQI_BANDS[5];
  return { ...band, shortLabel: band.label };
}
