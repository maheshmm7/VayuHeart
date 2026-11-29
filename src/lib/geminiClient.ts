import { createHash } from "crypto";
import { buildGroundedFallbackPlan } from "./fallbackPlan";
import type { HouseholdImpactMetrics } from "./impactCalculator";
import { planCache } from "./planCache";
import { buildGeminiPrompt, SYSTEM_INSTRUCTION } from "./promptBuilder";
import { ActionPlanSchema, type ActionPlan, type PlanRequest } from "./schemas";
import { applySafetyPolicy } from "./guidance";

export interface GeneratedPlanResult {
  plan: ActionPlan;
  source: "gemini" | "simulation";
  model: string;
  cached: boolean;
  fallbackReason?: string;
}

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
];
const GEMINI_TIMEOUT_MS = 18000;

function normalizeModelName(raw: string): string {
  return raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^models\//i, "");
}

function buildModelCandidates(configuredModel?: string): string[] {
  const candidates: string[] = [];
  const normalized = configuredModel ? normalizeModelName(configuredModel) : "";
  if (normalized) candidates.push(normalized);
  for (const fallback of FALLBACK_GEMINI_MODELS) {
    if (!candidates.includes(fallback)) {
      candidates.push(fallback);
    }
  }
  return candidates;
}

function computeCacheKey(input: PlanRequest, preferSimulation: boolean): string {
  const normalized = JSON.stringify({ ...input, preferSimulation, model: process.env.GEMINI_MODEL, configured: Boolean(process.env.GEMINI_API_KEY), revision: 2 });
  return createHash("sha256").update(normalized).digest("hex");
}

/**
 * Generates an ActionPlan via Google Gemini REST API with strict schema validation,
 * response caching, and graceful fallback to grounded local simulation when no API key
 * is configured or the upstream service is unreachable.
 */
export async function generateActionPlan(
  input: PlanRequest,
  metrics: HouseholdImpactMetrics,
  options?: { preferSimulation?: boolean },
): Promise<GeneratedPlanResult> {
  const preferSimulation = Boolean(options?.preferSimulation);
  const cacheKey = computeCacheKey(input, preferSimulation);
  const cached = planCache.get(cacheKey);
  if (cached) {
    return {
      plan: cached.plan,
      source: cached.source,
      model: cached.model,
      cached: true,
      fallbackReason: cached.fallbackReason,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  const candidates = buildModelCandidates(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).slice(0, 3);

  if (preferSimulation || !apiKey) {
    const plan = buildGroundedFallbackPlan(input, metrics);
    const fallbackReason = preferSimulation
      ? "Simulation preview selected."
      : "GEMINI_API_KEY is not configured; running grounded local simulation.";
    planCache.set(cacheKey, { plan, source: "simulation", model: "grounded-rule-engine", fallbackReason });
    return {
      plan,
      source: "simulation",
      model: "grounded-rule-engine",
      cached: false,
      fallbackReason,
    };
  }

  try {
    const promptText = buildGeminiPrompt(input, metrics);
    let lastStatus = 0;

    for (const model of candidates) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: promptText }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 6000,
            responseMimeType: "application/json",
          },
        }),
      });

      if (response.status === 404) {
        lastStatus = 404;
        continue;
      }

      if (!response.ok) {
        throw new Error(`Gemini API responded with status ${response.status}`);
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error("Empty response from Gemini API");
      }

      const parsedJson = JSON.parse(rawText);
      const validated = applySafetyPolicy(ActionPlanSchema.parse(parsedJson), input);
      // A bounded guard catches known unsupported claims; it is not a proof of semantic safety.
      const adviceText = JSON.stringify([validated.dailyRoutine, validated.indoorHacks, validated.sustainableAlternatives]);
      if (/\d\s*%|solar dispersion window|moisture bowls|(?:midday|noon) is (?:always )?safe/i.test(adviceText)) {
        throw new Error("Unsupported recommendation in AI output");
      }

      planCache.set(cacheKey, { plan: validated, source: "gemini", model });
      return {
        plan: validated,
        source: "gemini",
        model,
        cached: false,
      };
    }

    throw new Error(`Gemini API responded with status ${lastStatus || 404}`);
  } catch (error) {
    const safeStatusMatch =
      error instanceof Error && /status (\d{3})/.test(error.message)
        ? error.message.match(/status (\d{3})/)?.[1]
        : null;
    const fallbackPlan = buildGroundedFallbackPlan(input, metrics);
    return {
      plan: fallbackPlan,
      source: "simulation",
      model: "grounded-rule-engine",
      cached: false,
      fallbackReason: safeStatusMatch
        ? `Live Gemini AI returned status ${safeStatusMatch}; showing grounded local simulation.`
        : "Live Gemini AI temporarily unavailable; showing grounded local simulation.",
    };
  }
}
