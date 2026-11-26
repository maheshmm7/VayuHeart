import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getAqiSeverity, sanitizeText } from "@/lib/sanitize";

const API_TIMEOUT_MS = 8000;
const RATE_LIMIT_PER_MIN = 40;

interface GeoResult {
  results?: Array<{
    name: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
}

interface AirQualityResult {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
  };
}

/**
 * Looks up live city AQI & PM2.5 using the free, keyless Open-Meteo APIs.
 */
export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`aqi:${ip}`, RATE_LIMIT_PER_MIN, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many AQI lookups. Please wait briefly." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const rawCity = searchParams.get("city") ?? "";
  const city = sanitizeText(rawCity, 60);

  if (city.length < 2) {
    return NextResponse.json(
      { error: "Provide at least 2 characters for the city name." },
      { status: 400 },
    );
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city,
    )}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (!geoRes.ok) {
      throw new Error(`Geocoding failed (${geoRes.status})`);
    }
    const geoData = (await geoRes.json()) as GeoResult;
    const match = geoData.results?.[0];
    if (!match) {
      return NextResponse.json(
        { error: `No matching location found for "${city}". You can still simulate AQI manually.` },
        { status: 404 },
      );
    }

    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${match.latitude}&longitude=${match.longitude}&current=us_aqi,pm2_5,pm10`;
    const aqRes = await fetch(aqUrl, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (!aqRes.ok) {
      throw new Error(`Air quality lookup failed (${aqRes.status})`);
    }
    const aqData = (await aqRes.json()) as AirQualityResult;
    const usAqi = Math.round(aqData.current?.us_aqi ?? 160);

    return NextResponse.json({
      resolvedName: match.country ? `${match.name}, ${match.country}` : match.name,
      usAqi,
      pm25: aqData.current?.pm2_5 ?? null,
      pm10: aqData.current?.pm10 ?? null,
      severity: getAqiSeverity(usAqi),
    });
  } catch {
    return NextResponse.json(
      { error: "Live AQI lookup is currently unavailable. Use manual AQI override if needed." },
      { status: 502 },
    );
  }
}
