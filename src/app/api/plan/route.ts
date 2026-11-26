import { NextResponse } from "next/server";
import { generateActionPlan } from "@/lib/geminiClient";
import { calculateImpactMetrics } from "@/lib/impactCalculator";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { PlanRequestSchema } from "@/lib/schemas";

const MAX_BODY_BYTES = 12_000;
const RATE_LIMIT_PER_MIN = 20;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`plan:${ip}`, RATE_LIMIT_PER_MIN, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many plan requests. Please wait a moment before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType && !contentType.toLowerCase().includes("application/json")) {
      return NextResponse.json(
        { error: "Content-Type must be application/json." },
        { status: 415 },
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds maximum allowed size." },
        { status: 413 },
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds maximum allowed size." },
        { status: 413 },
      );
    }

    let jsonBody: unknown;
    try {
      jsonBody = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const preferSimulation =
      typeof jsonBody === "object" &&
      jsonBody !== null &&
      "preferSimulation" in jsonBody &&
      Boolean((jsonBody as { preferSimulation?: unknown }).preferSimulation);

    const parsed = PlanRequestSchema.safeParse(jsonBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed for your context inputs.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const impactMetrics = calculateImpactMetrics(parsed.data);
    const result = await generateActionPlan(parsed.data, impactMetrics, {
      preferSimulation,
    });

    return NextResponse.json(
      {
        ...result,
        impactMetrics,
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to generate winter smog action plan right now." },
      { status: 500 },
    );
  }
}
