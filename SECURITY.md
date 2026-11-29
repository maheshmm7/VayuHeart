# Security policy

## Implemented controls

- Gemini credentials remain server-side and use the `x-goog-api-key` header.
- JSON request validation, streamed 12,000-byte body limit, cross-origin plan rejection and Zod output validation.
- Per-instance IP limits: plan 20/minute, AQI 40/minute. Forwarded-IP trust depends on the hosting proxy; these are not distributed quota guarantees.
- Shared 18-second Gemini deadline and 8-second air-data deadline; bounded plan cache.
- Security headers are configured in `next.config.ts`; deployed header behaviour still needs verification.
- Input delimiter stripping, untrusted-context prompting, deterministic safety fields and limited rejection of unsupported model claims. These reduce some failure modes; they do not prove resistance to every prompt injection.

## Verification limits

Run `npm audit --omit=dev` with registry access and retain its dated output. A successful build is not a vulnerability audit. The implementation session could not reach the registry, so no fresh dependency-security verdict is claimed. Existing automated tests use mocked providers, not a live penetration test.

## Reporting

Do not publish credentials or exploit details in a public issue. Report privately via https://github.com/maheshmm7/VayuHeart/security/advisories/new where available, or contact the repository maintainer privately. Rotate any exposed credentials immediately.
