# Security Policy

## Supported Versions
Only the latest commit on the `main` branch is actively supported with security updates.

## Built-In Application Security Controls
VayuHearth implements defense-in-depth protections for client deployment:
- **Server-Side Token Isolation:** `GEMINI_API_KEY` is never exposed to browser bundles, client state, error messages, or URL query parameters; server requests pass it solely via the `x-goog-api-key` HTTP header.
- **HTTP Security Headers (`next.config.ts`):** Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`, and `poweredByHeader: false`.
- **Rate Limiting & Payload Caps:** `POST /api/plan` (`20 req/min` per IP, `12 KB` body limit, `application/json` `Content-Type` enforcement) and `GET /api/aqi` (`40 req/min` per IP) protect upstream quotas against abuse.
- **Input Sanitization & Prompt Grounding:** User text inputs are sanitized (`src/lib/sanitize.ts`) to strip control characters and prompt-injection delimiters, and both inputs and GenAI JSON responses are strictly validated with Zod 4 schemas.
- **Dependency Hygiene:** Production dependencies (`npm audit --omit=dev`) are kept free of known vulnerabilities.

## Reporting a Vulnerability
If you discover a security issue, **do not open a public GitHub issue with exploit details or credentials**. Report it privately to the repository maintainer via GitHub Security Advisories (`https://github.com/maheshmm7/VayuHeart/security/advisories/new`), including steps to reproduce and impact scope.
