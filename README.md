# VayuHearth — practical action during winter smog

A GenAI assistant for families and communities: create a routine, reduce indoor pollution sources, compare a travel alternative, and share a community action brief. Built for the Google PromptWars **Winter Smog & Urban Air Pollution Navigation** challenge.

## What the user does

1. Search for a city, town or village and select the correct result. The name and air panel update only after selection.
2. Fetch **modelled US AQI** for the selected Open-Meteo location. Missing or stale data is never presented as a current reading, and plan generation waits for a valid reading.
3. Choose who the plan is for, how you travel and your home ventilation. Optional details refine the estimate. Generate a plan.
4. Choose daily or indoor actions and review an illustrative travel impact estimate.
5. Scale the same household scenario to 1–500 participating households and copy a brief.

The desktop app uses a fixed viewport with a compact planning canvas and three result views: Today, At home and Your impact. Mobile uses stacked controls and cards. The dark Airroom theme changes colour with US AQI, with decorative motion disabled for reduced-motion settings. Air readings cannot be entered manually; illustrative travel and community estimates remain separate from the modelled AQI.

## GenAI and reliability

`POST /api/plan` validates input with Zod, computes illustrative impact values, and sends structured context to Gemini server-side. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` to a model available to your account. At most two candidates share an 18-second deadline. Output is parsed and schema-validated, critical safety fields are replaced by deterministic guidance, and a limited guard rejects known unsupported claims.

Missing credentials or provider errors return clearly labelled **Offline guidance · rule-based**. This is a usable fallback, not proof of successful GenAI integration. It does not interpret free-text constraints. A real Gemini response must be demonstrated before submission.

Air data is labelled **US AQI**, not India's national AQI. It is modelled city-level data, not a street sensor. Readings must match the selected city and satisfy freshness checks. No hourly forecast is available, so the application does not claim that noon is safe for outdoor activity.

## Setup

Requires Node.js 24 and npm. From the repository:

```sh
npm ci
```

Copy `.env.example` to `.env.local`, set `GEMINI_API_KEY` on the server, and optionally set `GEMINI_MODEL`. Never commit credentials.

```sh
npm run dev
```

Open http://localhost:3000. Without a Gemini key, the application uses labelled rule-based plan guidance. Air data still needs a working Open-Meteo connection.

## Verification

```sh
npm run audit:submission
```

Runs TypeScript, strict ESLint, all Vitest tests and a production build. Writes command logs, structured test results, a file hash inventory and `verification.json` under `.verification/`. It reports pass/fail, **not a predicted hackathon score**. Run `npm audit --omit=dev` separately with registry access.

Tests cover arithmetic, AQI boundaries, provider failures, request validation, model fallbacks, stale-response races, persistence, reset, UI journeys and non-visual axe accessibility rules. jsdom cannot verify layout, contrast, screen readers or native browser focus containment. See the [current audit](docs/FINAL_AUDIT_2026-11-29.md) for actual results and outstanding checks. The older verification report is a historical record of a different interface.

## Architecture

| Layer | Responsibility |
| --- | --- |
| `src/hooks/usePlanner.ts` | Validated generation, persistence, cancellation and reset |
| `src/hooks/useAirQuality.ts` | Debounced lookup, freshness and request races |
| `src/components/studio/` | Profile, air status, results, impact, community and privacy views |
| `src/lib/impactCalculator.ts` | Auditable scenario arithmetic; no model-generated totals |
| `src/lib/guidance.ts` | Conservative critical safety fields and source links |
| `src/lib/geminiClient.ts` | Server-side Gemini, bounded retries, validation and fallback |
| `src/app/api/` | AQI, plan and health endpoints |

## Limits that matter

- Commute factors are illustrative product assumptions, not local certified emission factors. No predicted AQI improvement, indoor PM2.5 reduction, health benefit or measured carbon reduction is claimed.
- Community totals assume identical participating households and full adoption. They are scenarios, not a forecast.
- In-memory cache and rate limits are per server instance. A distributed deployment needs shared quota controls for stronger abuse resistance.
- A safety prompt, schema and limited phrase guard cannot prove that all generated advice is safe. Follow official local advice.
- Geocoding suggestions show region and country. The user selects a specific result; the AQI request resolves that location's Open-Meteo ID. A provider outage leaves the reading unavailable rather than inventing a number.
- Browser state contains the profile and plan. Reset clears application storage; it cannot erase third-party provider records.

[Methodology](docs/METHODOLOGY.md) · [Submission guide](docs/SUBMISSION_GUIDE.md) · [Security](SECURITY.md) · [Privacy](TERMS_AND_PRIVACY.md) · [MIT licence](LICENSE)
