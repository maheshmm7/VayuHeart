import { z } from "zod";
export const AQI_MAX_AGE_MS = 30 * 60 * 1000;
export const AQI_CLOCK_SKEW_MS = 30 * 1000;
export const AqiReadingSchema = z.object({
    resolvedName: z.string().min(2), query: z.string().min(2),
    locationId: z.number().int().positive().optional(),
    usAqi: z.number().int().min(0).max(500), pm25: z.number().finite().nonnegative().nullable(),
    fetchedAt: z.string().datetime(), dataTime: z.string().nullable(),
    source: z.literal("Open-Meteo / CAMS"), scale: z.literal("US AQI"),
});
export type AqiReading = z.infer<typeof AqiReadingSchema>;
export function isFreshReading(reading: AqiReading | null, city: string, now = Date.now(), locationId?: number): boolean {
    if (!reading || reading.query.toLowerCase() !== city.trim().toLowerCase() || (locationId !== undefined && reading.locationId !== locationId))
        return false;
    const age = now - Date.parse(reading.fetchedAt);
    const dataAge = reading.dataTime ? now - Date.parse(reading.dataTime) : Infinity;
    return age >= -AQI_CLOCK_SKEW_MS && age < AQI_MAX_AGE_MS && dataAge >= -60 * 60 * 1000 && dataAge <= 3 * 60 * 60 * 1000;
}
