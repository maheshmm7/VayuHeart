# Calculation and data methodology

## Commute scenario

The user supplies a **daily round-trip distance**, baseline mode, target mode and 0–5 replacement days per week. The baseline assumes five commute days. Working from home has zero commute distance.

| Mode | Assumed kg CO2e/passenger-km |
| --- | ---: |
| Solo car | 0.190 |
| Motorbike / scooter | 0.080 |
| Carpool | 0.075 |
| Public transport | 0.045 |
| Walking / cycling | 0 |
| Working from home | 0 |

These coefficients are **illustrative assumptions**, not independently validated Indian fleet averages. Vehicle, fuel, occupancy, congestion, electricity and lifecycle effects can materially change results. Walking/cycling zero refers only to the modelled commute emissions, not a zero lifecycle footprint. The calculation does not recommend outdoor exercise during hazardous air.

For distance D, baseline factor B, alternative factor A and replacement days N:

- Baseline weekly kg = D × B × 5.
- Chosen weekly kg = D × [B × (5 − N) + A × N].
- Claimed saving = max(0, baseline − chosen). A worse alternative remains visible in the comparison.
- Monthly saving = weekly saving × 52 / 12; daily average = weekly saving / 7.
- Avoided solo trips = 2 × N only for a non-zero solo-car/scooter commute replaced by a non-solo mode. This assumes one outward and one return trip per day.

Worked example: 20 km/day, solo car to public transport, 3 days/week. Baseline 19.00 kg/week; chosen 10.30 kg/week; saving 8.70 kg/week and 37.70 kg/month; six solo trips avoided. Zero distance or zero replacement days means zero savings. Community totals multiply the displayed rounded household values by the participating count (1–500), keeping the brief and cards consistent.

No household heating, filtration, tree equivalents, indoor PM2.5 percentage, health effects or ambient AQI improvement is inferred from these values.

## Air-quality provenance

The user selects a place from Open-Meteo geocoding suggestions. The air endpoint resolves its location ID and requests CAMS model data for those coordinates. The UI shows the resolved name, US AQI scale, provider and model timestamp. It is not a local station measurement and must not be compared directly with India's national AQI categories.

Readings are rejected if missing, malformed, outside supported 0–500 AQI, from another selected place, fetched more than 30 minutes ago, or with a model timestamp more than 3 hours old / more than 1 hour ahead. An out-of-range or unavailable reading produces an error, never a fabricated normal value. A generated plan is cleared on reload after 30 minutes; while open it retains a generation timestamp and should be regenerated as conditions change.

US AQI categories: Good 0–50, Moderate 51–100, Unhealthy for sensitive groups 101–150, Unhealthy 151–200, Very unhealthy 201–300, Hazardous 301–500. There is no hourly forecast; the app cannot identify a safe outdoor hour.

## Advice sources and limitations

- AirNow AQI categories: https://www.airnow.gov/aqi/aqi-basics/
- Open-Meteo air quality data and attribution: https://open-meteo.com/en/docs/air-quality-api
- US EPA air cleaners and filters: https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home

These sources support categories, data provenance and general filtration/source-control principles. They do **not** validate the application's commute coefficients. Critical guidance avoids indoor generator use and sealing required combustion ventilation. AI output receives schema validation, deterministic safety fields and limited known-claim rejection. This is not comprehensive medical or semantic verification.
