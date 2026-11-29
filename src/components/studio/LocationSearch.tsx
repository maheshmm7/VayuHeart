"use client";
import { useEffect, useRef, useState } from "react";
import { AppInput } from "@/components/ui/Primitives";

type Place = { id: number; name: string; label: string };
export function LocationSearch({ value, locationId, onSelect, onDraftChange }: { value: string; locationId?: number; onSelect: (place: Place) => void; onDraftChange: () => void }) {
  const [draft, setDraft] = useState(value);
  const [places, setPlaces] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const request = useRef(0);
  useEffect(() => {
    const query = draft.trim();
    if (query === value && locationId) return;
    if (query.length < 3) return;
    const controller = new AbortController();
    const id = ++request.current;
    const timer = setTimeout(async () => {
      setStatus("Finding places…");
      try {
        const response = await fetch(`/api/locations?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const data: { places: Place[] } = await response.json();
        if (id !== request.current) return;
        setPlaces(data.places);
        setOpen(true);
        setActive(-1);
        setStatus(data.places.length ? "Select the correct place below." : "No matching place found. Try a nearby town.");
      } catch { if (!controller.signal.aborted && id === request.current) { setPlaces([]); setStatus("Suggestions unavailable. Please retry."); } }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [draft, value, locationId]);
  function select(place: Place) { ++request.current; setDraft(place.label); setPlaces([]); setOpen(false); setStatus(`${place.label} selected.`); onSelect(place); }
  return <div className="vh-location-search"><AppInput id="vh-city" role="combobox" aria-autocomplete="list" aria-expanded={open && places.length > 0} aria-controls="vh-place-options" aria-activedescendant={active >= 0 && open ? `vh-place-${active}` : undefined} autoComplete="off" maxLength={120} value={draft} onChange={(event) => { onDraftChange(); setDraft(event.target.value); setPlaces([]); setStatus(event.target.value.trim().length < 3 ? "Enter at least three letters." : "Select a suggested place to update the air reading."); setOpen(true); }} onFocus={() => { if (places.length) setOpen(true); }} onBlur={() => { setTimeout(() => setOpen(false), 120); }} onKeyDown={(event) => {
    if (event.key === "Escape") { setOpen(false); return; }
    if (!places.length || !open) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((current) => (current + 1) % places.length); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((current) => (current + places.length - 1) % places.length); }
    if (event.key === "Enter" && active >= 0) { event.preventDefault(); select(places[active]); }
  }} placeholder="Search city, town or village" />
    {open && places.length > 0 && <ul id="vh-place-options" role="listbox" className="vh-place-options">{places.map((place, index) => <li key={place.id} id={`vh-place-${index}`} role="option" aria-selected={active === index} onMouseDown={(event) => event.preventDefault()} onClick={() => select(place)}>{place.label}</li>)}</ul>}
    <p className="vh-location-hint" role="status">{draft !== value ? status || "Select a suggested place to update the air reading." : ""}</p>
  </div>;
}
