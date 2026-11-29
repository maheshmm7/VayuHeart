# Terms, privacy and safety

VayuHearth provides general planning information. Follow official local air-quality advice. It does not diagnose illness or replace qualified medical care, environmental testing or emergency services.

## Data handling

- Browser localStorage (`vayuhearth.workspace.v2`) retains the profile, free-text notes, generated plan and source label. Reset removes both current and previous application storage keys. Expired plans are not restored after 30 minutes; profile data can remain until reset.
- The server receives the submitted profile and notes. When Gemini is enabled, these fields are sent to Google to generate the plan. Do not enter names, addresses, medical records or other sensitive details. Free text can contain personal information; it is not automatically anonymised.
- City queries go to Open-Meteo geocoding; coordinates go to its air-quality endpoint. Provider and hosting services apply their own policies and may process request metadata.
- The application has no user-account database. Plans can be held in a bounded in-memory server cache for 10 minutes, and rate-limit records are held in memory. This is not a promise that hosting or provider logs contain no data.
- Reset clears browser application storage, not remote provider or hosting records. Copying a community brief uses the clipboard only when requested.

## Estimates and availability

Commute figures are illustrative scenarios using stated coefficients, not measured reductions. Community projections assume identical households and full adoption. No indoor concentration reduction, health benefit or ambient AQI improvement is quantified. Air data is modelled US AQI. If air data is unavailable, a new plan cannot be generated; offline plan guidance describes Gemini availability only and does not interpret free-text notes. See `docs/METHODOLOGY.md` for assumptions.
