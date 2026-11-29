# VayuHearth audit — 29 November 2026

## Verdict

The first organiser result supplied by the user is **95.57/100**: Code Quality 86, Security 98, Efficiency 100, Testing 94, Accessibility 99, and Problem Statement Alignment 99. There is **no second official result or verified rank**. The current code is an uncommitted local working tree, so this audit does not show what the public GitHub repository would score today. The challenge document lists these six categories but does not publish a weighting formula or a reproducible scoring model. A 100 in every category cannot be certified locally.

My subjective estimate for this working tree is **about 96/100, with a plausible range of 93–98** if the organiser evaluates the same revision. This is a judgement under an unknown evaluator, not a calculated result or proof of improvement. The range includes a lower score than the first attempt. Do not submit solely because of this estimate: the supplied rules say the latest submission score counts.

| Criterion | First official score | Current subjective range | Evidence and remaining risk |
| --- | ---: | ---: | --- |
| Code Quality | 86 | 86–93 | TypeScript and zero-warning lint pass; responsibilities are separated into hooks, routes and presentation. The stylesheet still contains layered overrides and historical selectors; 175 tracked development files and older documents add review noise. |
| Security | 98 | 96–99 | `npm audit` reports zero advisories after upgrading Vitest; server-side key, bounded input, origin checks, headers and rate limits exist. Limits are per instance, and the plan API accepts a client-supplied AQI rather than independently verifying its provenance. |
| Efficiency | 100 | 96–100 | Production build passes; local candidate files are about 5 MB against the supplied 10 MB limit. No load or real-user performance benchmark was run. Live geocoding, air and Gemini calls depend on external latency. |
| Testing | 94 | 94–98 | 96/96 automated tests pass; desktop, tablet and phone journeys were exercised in a browser. A finite set of tests does not cover all browsers, zoom levels, long model output or provider outages in production. |
| Accessibility | 99 | 92–99 | Automated axe rules pass, controls have labels, the select supports arrow/Enter, and reduced-motion CSS exists. Contrast, full screen-reader use, 200% zoom and touch/keyboard combinations have not been certified. The short-phone result needs one content-region scroll. |
| Problem Statement Alignment | 99 | 97–100 | Family and community modes, location/lifestyle inputs, low-emission routines, indoor guidance, sustainable swaps, illustrative impact and live Gemini output directly address the brief. Modelled US AQI must not be presented as a measured street reading. |

The ranges are deliberately **not** averaged into an official total: the evaluator weights and method are unknown. The single 96 estimate is a qualitative judgement anchored to the prior official 95.57 and the observed changes, with substantial uncertainty.

## Reproducible local evidence

- `npm run audit:submission`: typecheck, zero-warning lint, **96 passed / 0 failed**, production build, and local file-size gate passed. The machine-readable result and logs are in `.verification/` (ignored from Git). The latest inventory counted 248 files and 4,995,406 bytes, before this report's final edit; this is not the organiser's archive measurement.
- Push-readiness recheck: a separate source copy at `F:\workspace\vayuhearth-ci-check-20261129` completed `npm ci` with zero advisories, then typecheck, zero-warning lint, **96/96 tests**, and an optimised production build. A direct `npm ci` in the active working directory initially hit a Windows native-binary file lock; `npm install` restored it and the full local audit passed again. This isolated check is evidence that the lockfile installs cleanly; it is not a deployed CI run.
- The connected GitHub branch search returned `main` as the only branch for `maheshmm7/VayuHeart`. It did not verify that these uncommitted local changes have reached that branch or the organiser's upload-size calculation.
- `npm audit --omit=dev`: zero production advisories. The initial full audit found three test-toolchain advisories (two critical); Vitest was upgraded to `^5.1.2`. An independent final `npm audit --audit-level=moderate` exited successfully with **zero advisories**.
- Browser at `http://localhost:3000/`: New Delhi showed **227 US AQI / Very unhealthy** with a purple palette; typing Chennai immediately invalidated the old reading and disabled plan creation. Suggestions identified **Chennai, Tamil Nadu, India**; selecting it produced **101 US AQI / Unhealthy for sensitive groups**, with an orange palette. These are time-dependent Open-Meteo/CAMS model estimates observed during the audit, not a permanent truth or a sensor-accuracy claim.
- Live plan generation displayed **Made with Gemini** and a plan grounded to Chennai's 101 US AQI. Today, At home and Your impact tabs were opened; impact showed an illustrative 9.1 kg CO₂e/month saving and community ripple with assumptions. A successful local generation does not prove the deployed secret or future provider availability.
- Document dimensions matched viewport dimensions at desktop **1526 × 732**, tablet **820 × 876**, phone **390 × 844**, and compact phone **375 × 667**. The desktop result had no clipped card content in the inspected view. A visible empty gap before the optional-details control was removed. At 375 × 667, the impact card previously clipped 228 px of content into 94 px; it now has full height within one scrollable result region. The document itself remains fixed. This is a necessary accessibility trade-off on short screens, not a claim that every internal region is unscrollable.
- The optional-details dialog and choice menu were opened in the browser. Arrow and Enter selected a different travel option. No full screen-reader or cross-browser certification was performed.

## Alignment with the supplied brief

The brief asks for a GenAI assistant for families and communities during winter smog, with low-emission daily routines, indoor-air actions, sustainable alternatives tailored to location and lifestyle, and a clear explanation of impact. The current flow implements each of these. Its AQI is a modelled **US AQI** from a chosen Open-Meteo place. Savings are illustrative scenario arithmetic and are kept separate from the air reading. The safety guidance does not promise a safe hour or a measured health outcome. Gemini failure is labelled as rule-based fallback; optional free-text notes may need manual consideration in that fallback.

## Release blockers and honest limits

1. **The public submission is not updated.** The working tree contains many modified and new files on local `main`; no push, deployment, second organiser evaluation or leaderboard check is recorded. Local evidence cannot increase the public score or rank.
2. The plan endpoint trusts a validated but client-supplied AQI value. A direct API caller could submit a fictitious value even though the UI requires a selected live place. Server-side revalidation or a verifiable short-lived reading token would close this gap, with latency and testing cost. Do not advertise the plan endpoint as provenance-proof.
3. The fixed document viewport needs a single result-region scroll on small, short screens to keep all content reachable. Demanding both zero scrolling anywhere and full legible detail at every size is physically incompatible.
4. The legacy CSS and tracked development files are maintainability debt. The supplied 10 MB check is on working files, not a remote clone or upload measurement.
5. CI and the deployed revision must be checked after commit and push. The user's first score and rank will change only if the organiser re-evaluates a matching new submission.

## Submission decision

Commit, push and deploy the exact tested revision, repeat the browser path on the deployed URL with a real Gemini key, capture the new organiser score and rank, then compare them with the first official result. Until those steps, there is no evidence that the score or leaderboard rank has risen. The local audit cannot guarantee 100 in any criterion.
