# VayuHearth submission guide — 29 November 2026

## The actual journey

The user searches for a city, town or village and selects a geocoding suggestion. The application fetches a modelled **US AQI** for that place; typing alone clears the previous reading and cannot generate a plan. The user chooses Family or Community, a travel mode and a home condition, with extra fields in an optional dialog. Gemini generates a structured clean-air plan when configured; a clearly labelled rule-based plan is available when it is not. The result has Today, At home and Your impact views. Travel and community impact figures are illustrative assumptions, not measured AQI or health improvements.

## Before another submission

1. Review the current [audit](FINAL_AUDIT_2026-11-29.md), especially its limitations and score uncertainty.
2. Commit the working tree to the **one existing branch** and push it. Until then, the public repository does not contain these changes. Remove the 175 tracked `.agents/` development files from the index if practical while keeping local copies; `.gitignore` alone cannot untrack them.
3. Confirm CI uses the same lockfile, passes `npm ci`, `npm audit` and `npm run audit:submission`, and records the deployed commit.
4. Deploy that exact commit with `GEMINI_API_KEY` set on the server. Never put a key in source or browser code.
5. Check the deployed site with a fresh browser: select two locations, verify reading provenance and theme changes, generate a plan that says **Made with Gemini**, inspect all three result views, and exercise unavailable-data handling. Capture actual evidence.
6. Complete the organiser's required form, repository URL, demo and any required public post. Verify the deadline and remaining attempts before sending. The supplied rules say the latest score counts.

## Suggested two-minute demonstration

1. State the smog problem and show location suggestion selection for two cities. Explain that the reading is modelled US AQI, not a local sensor measurement.
2. Choose Family, change travel and home conditions, generate a live Gemini plan, and show the source badge.
3. Review the daily action and indoor action, then show the travel estimate and community ripple with assumptions.
4. Show the privacy and sources dialog and explain the labelled fallback if Gemini is unavailable.

## Evidence after the organiser evaluates it

Record the submitted commit, deployment URL, submission ID, timestamp, six component scores, total score, rank and participant count. The supplied first score was **95.57/100**; no subsequent official score or leaderboard position has been verified. A local passing test suite cannot prove a 100/100 score or a higher rank.
