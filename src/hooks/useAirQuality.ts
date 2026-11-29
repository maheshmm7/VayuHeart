"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AqiReadingSchema, isFreshReading, type AqiReading } from "@/lib/airQuality";
/** Abort requests and discard late responses whenever the location or mode changes. */
export function useAirQuality(city: string, locationId?: number) {
    const [reading, setReading] = useState<AqiReading | null>(null);
    const [loadingKey, setLoadingKey] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ key: string; text: string } | null>(null);
    const [clock, setClock] = useState(() => Date.now());
    const sequence = useRef(0);
    const controller = useRef<AbortController | null>(null);
    const invalidate = useCallback(() => { ++sequence.current; controller.current?.abort(); }, []);
    const refresh = useCallback(async () => {
        const query = city.trim();
        if (query.length < 2 || !locationId)
            return;
        const key = `${locationId}:${query}`;
        controller.current?.abort();
        const active = new AbortController();
        controller.current = active;
        const requestId = ++sequence.current;
        setLoadingKey(key);
        setNotice({ key, text: "Checking modelled outdoor conditions…" });
        try {
            const response = await fetch(`/api/aqi?city=${encodeURIComponent(query)}&id=${locationId}`, { signal: active.signal });
            const data: unknown = await response.json();
            const result = AqiReadingSchema.safeParse(data);
            if (!response.ok || !result.success || !isFreshReading(result.data, query, Date.now(), locationId))
                throw new Error("No current valid reading");
            if (requestId !== sequence.current)
                return;
            setReading(result.data);
            setClock(Date.now());
            setNotice(null);
        }
        catch {
            if (requestId !== sequence.current || active.signal.aborted)
                return;
            setReading(null);
            setNotice({ key, text: "Air data unavailable for this place. Retry in a moment; no reading has been invented." });
        }
        finally {
            if (requestId === sequence.current)
                setLoadingKey(null);
        }
    }, [city, locationId]);
    useEffect(() => {
        const timer = setTimeout(() => void refresh(), 600);
        return () => { clearTimeout(timer); invalidate(); };
    }, [refresh, invalidate]);
    useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 30000); return () => clearInterval(timer); }, []);
    const key = `${locationId ?? 0}:${city.trim()}`;
    return { reading: locationId && isFreshReading(reading, city, clock, locationId) ? reading : null,
        loading: loadingKey === key, message: notice?.key === key ? notice.text : null, refresh };
}
