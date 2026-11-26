# VayuHearth — Winter Smog & Urban Air Action Co-Pilot

**GOOGLE PromptWars: Virtual (Exclusive Edition)**

## Chosen Vertical
**Winter Smog & Urban Air Pollution Navigation (Families & Communities):**
A GenAI-powered assistant that helps both individual households (**Family Mode**) and residential/school groups (**Community Mode**) navigate severe winter smog through tailored low-emission daily routines, practical indoor air quality hacks, sustainable lifestyle swaps, and clear quantitative explanations of the direct impact of their choices.

---

## Approach & Logic

1. **Unified Family + Community Architecture (Single Pipeline, Zero Duplication)**
   - Users switch seamlessly between **Family Mode** (household size, vulnerable groups, commute, cooking/heating, window sealing) and **Community Mode** (apartment RWAs, school zones, street blocks, local pollution triggers like leaf burning, school traffic, or diesel generators).
   - Both modes share one validated context schema (`PlanRequestSchema`), one deterministic impact engine (`impactCalculator.ts`), and one structured GenAI output pipeline.
   - A **Community Ripple Simulator** scales family actions to neighborhood level (1–200 households) and generates a one-click copyable **Community Action Brief**.

2. **Grounded GenAI + Anti-Hallucination Design**
   - Quantitative estimates (`CO2e` saved, indoor `PM2.5` exposure reduction %, solo car trips eliminated, tree equivalents) are computed deterministically in [`src/lib/impactCalculator.ts`](src/lib/impactCalculator.ts) and passed to Gemini as `<VERIFIED_METRICS>`.
   - Untrusted user fields (`city`, `customNotes`) are sanitized ([`src/lib/sanitize.ts`](src/lib/sanitize.ts)) and wrapped inside `<USER_CONTEXT>` delimiters to mitigate prompt injection.
   - Gemini responses use `responseMimeType: "application/json"` and are strictly validated at runtime with Zod 4 (`ActionPlanSchema`), with automatic fallback across active Gemini models (`gemini-3.5-flash-lite` → `gemini-3.5-flash` → `gemini-3.8-flash` → `gemini-2.5-flash` → `gemini-flash-latest`) if a model returns `404`.
   - If `GEMINI_API_KEY` is omitted or offline simulation mode is toggled, the backend transparently falls back to a context-grounded local rule engine (`buildGroundedFallbackPlan`).

3. **Minimalist Swiss Civic Studio & Branded Loading Experience**
   - Built with a three-layer CSS token system ([`design-system/vayuhearth/MASTER.md`](design-system/vayuhearth/MASTER.md): Deep Cobalt `#1E3A8A`, Signal Terracotta `#EA580C`, Crisp Paper `#F8FAFC`, Pure White cards with `#E2E8F0` hairline borders, and uniform `h-10` / `rounded-[10px]` primitives).
   - Structured as a desktop Studio Shell (`Left Navigation Rail` + `Top Command Bar` + `Single-Screen Tabbed Views`: `Context & Setup`, `Daily Routine`, `Indoor Hacks`, `Swaps & Impact`, `Community Pact`) that stacks cleanly on mobile and tablet viewports without nested double-scrollbars.
   - Features the custom **VayuHearth** SVG emblem ([`src/components/brand/VayuHearthLogo.tsx`](src/components/brand/VayuHearthLogo.tsx)) rendered during initial site load ([`src/components/brand/InitialSplashGate.tsx`](src/components/brand/InitialSplashGate.tsx)), route transitions ([`src/app/loading.tsx`](src/app/loading.tsx)), favicon ([`src/app/icon.svg`](src/app/icon.svg)), and multi-step plan generation ([`src/components/brand/VayuHearthLoader.tsx`](src/components/brand/VayuHearthLoader.tsx)), respecting `prefers-reduced-motion`.

4. **Restructured Component Architecture**
   - [`src/components/ui/Primitives.tsx`](src/components/ui/Primitives.tsx) — Standardized `AppButton`, `AppInput`, `AppSelect` (custom accessible `role="combobox"`/`role="listbox"` dropdown), and `AppCard` primitives
   - [`src/components/brand/`](src/components/brand) — Logo emblem, multi-step branded loader, and initial splash gate
   - [`src/components/studio/`](src/components/studio) — `VayuHearthStudio`, `StudioSidebar`, `SetupGridView`, `ScopeSwitcher`, `PlanResultsViews`, `ImpactChart`, `RippleSimulator`, and `TermsPrivacyModal`

---

## How the Solution Works

```text
User Context (Family or Community, persisted in localStorage)
   ├── Auto-Synced Live AQI ──────▶ GET /api/aqi (Open-Meteo Geocoding + Air Quality)
   ├── Health Check ──────────────▶ GET /api/health
   └── Submit Action Plan ────────▶ POST /api/plan
                                      ├── Per-IP Rate Limit + 12 KB Payload Cap + Zod Validation
                                      ├── Deterministic Impact Metrics (impactCalculator.ts)
                                      ├── Bounded TTL Response Cache (planCache.ts)
                                      └── Google Gemini REST API (x-goog-api-key header + 404 fallback)
                                            └── Zod ActionPlanSchema Validation ──▶ Studio Tabs + Ripple Simulator
```

### Key Features
- **Scope Switcher:** `Family Mode` ↔ `Community Mode` with accessible `tablist` keyboard navigation.
- **Auto-Synced Live AQI + Optional What-If Override:** Automatically fetches live US AQI & `PM2.5` via Open-Meteo in a read-only readout card, with an optional *"Simulate custom / what-if AQI"* toggle for scenario testing.
- **Session Persistence Across Refresh:** Browser `localStorage` (`src/lib/storage.ts`) preserves your city, lifestyle choices, and generated plan across page reloads with a one-click **Reset** action.
- **Low-Emission Daily Routine:** Time-blocked schedule aligned with winter temperature-inversion windows (midday dispersion vs. dawn/dusk trapping).
- **Indoor Air Quality Hacks:** Ranked by effort (`Free (5 min)`, `Low-Cost DIY` such as Corsi-Rosenthal box-fan filters, `Equipment`).
- **Sustainable Alternatives & Direct Impact:** Live Baseline-vs-Optimized comparison chart (`ImpactChart`) paired with realistic swaps and cause-and-effect explanations.
- **Community Ripple Simulator & Shareable Brief:** Interactive `1–200` household multiplier slider + one-click copyable neighborhood brief.
- **Terms, Privacy & Safety:** Persistent footer disclaimer and accessible **Terms & Privacy** dialog ([`TERMS_AND_PRIVACY.md`](TERMS_AND_PRIVACY.md)).

---

## Tech Stack
- **Framework:** Next.js 16 (`16.4.6`, Turbopack App Router) + React 19 + TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 + reduced-motion-safe CSS animations
- **Validation:** Zod 4 (`4.6.7`)
- **GenAI:** Google Gemini REST API (`gemini-3.5-flash-lite` default with automatic `404` model fallback via `POST /api/plan`)
- **Testing:** Vitest + React Testing Library + jsdom (`40` automated tests across `6` suites)

---

## Setup Instructions

1. **Clone the repository** and install dependencies:
   ```bash
   git clone https://github.com/maheshmm7/VayuHeart.git
   cd VayuHeart
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Google AI Studio API key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   *(If `GEMINI_API_KEY` is omitted, the app runs safely in offline **Grounded Simulation Mode**.)*
3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Run tests, typecheck, lint, audit, and production build:**
   ```bash
   npm test
   npm run typecheck
   npm run lint
   npm run audit:submission
   npm run build
   ```

---

## Deployment & Client Handover Checklist
- **Server-Side Token Security:** `GEMINI_API_KEY` is read exclusively on the server and sent via the `x-goog-api-key` HTTP header (never embedded in URL query strings, client bundles, or error payloads).
- **HTTP Security Headers (`next.config.ts`):** Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`, and `poweredByHeader: false`.
- **Abuse & Quota Protection (`src/lib/rateLimit.ts`):** Per-IP sliding-window rate limits (`20 req/min` on `POST /api/plan`, `40 req/min` on `GET /api/aqi`), `12 KB` payload size cap, strict `application/json` `Content-Type` enforcement, and Zod input/output schema validation.
- **Health Probe (`GET /api/health`):** Returns `{ status: "ok", service: "vayuhearth", aiConfigured, timestamp }` without exposing credentials.

---

## Assumptions & Limitations
- **Heuristic Impact Estimates:** Emission factors (`kg CO2e/km`) and indoor `PM2.5` exposure drops are conservative planning estimates derived from typical urban commute and sealing assumptions, not sensor-calibrated clinical measurements.
- **Live AQI Availability:** Live city AQI lookup relies on Open-Meteo public endpoints; if offline or rate-limited, users can enable the optional simulation override.
- **In-Memory Cache & Rate Limiter:** Plan caching (`planCache.ts`) and rate limiting (`rateLimit.ts`) are scoped per running Node.js server instance without external database dependencies.
- **Non-Advisory Disclaimer:** VayuHearth is an informational tool and does not replace medical professionals, certified environmental testing, official municipal air-quality advisories, or legal counsel.

---

## Governance & Documentation
- License: [MIT License](LICENSE)
- Security Policy: [SECURITY.md](SECURITY.md)
- Terms & Privacy Notice: [TERMS_AND_PRIVACY.md](TERMS_AND_PRIVACY.md)
