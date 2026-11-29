# VayuHearth verification report — 28 November 2026

**Historical record only.** This predates the current place-selection flow and removal of manual AQI entry. Its interface and test claims do not certify the present working tree. Re-run verification before citing an updated score or deployment claim.

The revised application is in the local working tree. It has not been committed, pushed, deployed or submitted for another organiser evaluation. The supplied official baseline remains **95.57/100** (Code Quality 86, Security 98, Efficiency 100, Testing 94, Accessibility 99, Alignment 99). No later official score or rank is known.

## Implementation

The interface uses a fixed dark viewport with six AQI-responsive palettes. Setup and results use named pages with a section selector and Previous/Next controls. The earlier whole-application scaling is removed. The profile includes Family/Community, city, what-if AQI, vulnerable people, travel choices, energy, ventilation, budget and optional notes. Result pages cover risk, daily actions, indoor guidance, illustrative impact, community participation, sources and limitations. Gemini output is validated and safety constrained; offline guidance is labelled and its safe fallback reason is shown.

## Verified locally

| Check | Result |
| --- | --- |
| TypeScript | Pass |
| Zero-warning ESLint | Pass |
| Vitest | 111 passed, 0 failed |
| Optimised Next.js build | Pass |
| Production dependency advisory scan | 0 reported by `npm audit --omit=dev` |
| Candidate working-tree size | About 4.98 MB in the local inventory; organiser archive measurement may differ |
| Production browser | Gemini generation observed once; a separate attempt used labelled fallback |
| Browser layout | No document scroll or whole-page scaling in tested desktop, tablet and phone viewports; see detailed measurements |

The machine-readable audit and command logs are in `.verification/`. The browser review, precise dimensions and limitations are in [UI_VERIFICATION_2026-11-28.md](UI_VERIFICATION_2026-11-28.md). The UI review on the final optimised build confirmed that the overview card fits its content on desktop and phone, with an action preview on desktop. A production fallback reported that Gemini was temporarily unavailable; a fresh production run succeeded. An exact cause for that intermittent failure was not recorded.

## Limits and submission decision

The page is fixed at tested viewport sizes. Each section has an internal overflow fallback so unusually long generated text or extreme zoom remains accessible. No finite set of viewport and content checks can prove zero internal scrolling for every device and every model response. Contrast certification, full screen-reader testing, 200% zoom, physical mobile keyboard behaviour and every browser engine have not been completed.

The repository still contains tracked development assets. Git metadata is read-only in this workspace, so this session cannot untrack them, commit or push. Deployment and official attempt 2 remain pending. The supplied rules indicate the latest submission score counts; re-submit only after the matching revision is deployed and checked. Local checks do not calculate a 100/100 organiser score or a leaderboard change.
