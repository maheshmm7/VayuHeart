import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sanitizeText } from "@/lib/sanitize";

const PlaceSchema = z.object({ id: z.number().int().positive(), name: z.string(), admin1: z.string().optional(), country: z.string(), latitude: z.number(), longitude: z.number() });
const ResultsSchema = z.object({ results: z.array(PlaceSchema).optional() });
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const query = sanitizeText(new URL(request.url).searchParams.get("q") ?? "", 120);
  if (query.length < 3) return NextResponse.json({ places: [] });
  const rate = checkRateLimit(`locations:${getClientIp(request)}`, 60, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Too many location searches. Please try again shortly." }, { status: 429 });
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!response.ok) throw new Error("Geocoding unavailable");
    const places = (ResultsSchema.parse(await response.json()).results ?? []).map(({ id, name, admin1, country }) => ({ id, name: sanitizeText(name, 120), label: sanitizeText([name, admin1, country].map((part) => (part ? sanitizeText(part, 120) : "")).filter(Boolean).join(", "), 140) })).filter((place) => place.label.length <= 120);
    return NextResponse.json({ places }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Location suggestions are unavailable. Please retry." }, { status: 502 });
  }
}
