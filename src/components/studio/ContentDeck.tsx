"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AppButton } from "@/components/ui/Primitives";

export type DeckPage = { title: string; content: ReactNode };

/** Keeps navigation stable while presenting one complete topic at a time. */
export function ContentDeck({ pages, label }: { pages: DeckPage[]; label: string }) {
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const current = Math.min(index, pages.length - 1);
  function navigate(next: number) {
    moved.current = true;
    setIndex(next);
  }
  useEffect(() => { if (moved.current) panel.current?.focus({ preventScroll: true }); }, [index]);
  return <section className="vh-deck" aria-label={label}>
    <div className="vh-deck-toolbar">
      <label className="vh-deck-select">{label}<select aria-label={`${label} section`} value={current} onChange={(e) => navigate(Number(e.target.value))}>{pages.map((page, i) => <option key={`${page.title}-${i}`} value={i}>{i + 1}. {page.title}</option>)}</select></label>
      <span className="vh-page-count" aria-live="polite">{current + 1} / {pages.length}</span>
      <AppButton variant="outline" aria-label="Previous section" disabled={current === 0} onClick={() => navigate(current - 1)}><ArrowLeft size={18} /></AppButton>
      <AppButton variant="outline" aria-label="Next section" disabled={current === pages.length - 1} onClick={() => navigate(current + 1)}><ArrowRight size={18} /></AppButton>
    </div>
    <div className="vh-deck-panel" ref={panel} tabIndex={-1} role="region" aria-label={pages[current].title} key={current}>{pages[current].content}</div>
  </section>;
}
