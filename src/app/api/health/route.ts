import { NextResponse } from "next/server";

/**
 * Deployment health check endpoint for uptime probes without exposing secrets.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "vayuhearth",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
