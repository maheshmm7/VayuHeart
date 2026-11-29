import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getAqiSeverity, sanitizeText } from "@/lib/sanitize";
const PlaceSchema = z.object({ name: z.string(), country: z.string().optional(), admin1: z.string().optional(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
const AirSchema = z.object({ current: z.object({ time: z.string(), us_aqi: z.number().finite().min(0).max(500), pm2_5: z.number().finite().nonnegative().nullable().optional() }) });
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function GET(request: Request) {
  const rate = checkRateLimit(`aqi:${getClientIp(request)}`, 40, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Too many AQI lookups. Please wait briefly." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const city = sanitizeText(new URL(request.url).searchParams.get("city") ?? "", 120);
  const rawId = new URL(request.url).searchParams.get("id");
  const locationId = rawId && /^[1-9]\d{0,11}$/.test(rawId) ? Number(rawId) : null;
  if (!locationId) return NextResponse.json({ error: "Select a place from the location suggestions." }, { status: 400 });
  if (city.length < 2) return NextResponse.json({ error: "Provide at least 2 characters for the city name." }, { status: 400 });
  try {
    const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${locationId}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!geo.ok) throw new Error("Geocoding unavailable");
    const match = PlaceSchema.parse(await geo.json());
    const resolvedName = sanitizeText([match.name, match.admin1, match.country].map((part) => (part ? sanitizeText(part, 120) : "")).filter(Boolean).join(", "), 120);
    if (resolvedName !== city) return NextResponse.json({ error: "The selected place no longer matches the query. Select it again." }, { status: 400 });
    const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${match.latitude}&longitude=${match.longitude}&current=us_aqi,pm2_5&timezone=GMT`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!response.ok) throw new Error("Air data unavailable");
    const { current } = AirSchema.parse(await response.json());
    const dataTime = new Date(current.time.endsWith("Z") ? current.time : `${current.time}Z`);
    const dataAge = Date.now() - dataTime.getTime();
    if (!Number.isFinite(dataAge) || dataAge > 3 * 60 * 60 * 1000 || dataAge < -60 * 60 * 1000) throw new Error("Stale air data");
    const usAqi = Math.round(current.us_aqi);
    return NextResponse.json({ query: city, locationId, resolvedName,
      usAqi, pm25: current.pm2_5 ?? null, dataTime: dataTime.toISOString(), fetchedAt: new Date().toISOString(),
      source: "Open-Meteo / CAMS", scale: "US AQI", severity: getAqiSeverity(usAqi) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Current modelled air data is unavailable or invalid for this place. Retry later." }, { status: 502 });
  }
}
