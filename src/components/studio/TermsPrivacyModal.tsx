"use client";
import { useEffect, useRef } from "react";
import { AppButton } from "@/components/ui/Primitives";
import { VAYUHEARTH_DISCLAIMER, GUIDANCE_SOURCES } from "@/lib/guidance";
export function TermsPrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.showModal(); close.current?.focus();
    const current = dialog.current;
    return () => { current?.close(); previous?.focus(); };
  }, [open]);
  if (!open) return null;
  return <dialog ref={dialog} aria-labelledby="vh-privacy-title" className="vh-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}><h2 id="vh-privacy-title">Privacy & sources</h2><p>Your profile and plan are stored in this browser. Reset clears them. Your city is sent to Open-Meteo for air lookup. When AI is available, the selected profile and optional notes are sent through our server to Google Gemini. The server may cache plans for up to ten minutes. Avoid identifying or medical details.</p><h3>What these numbers mean</h3><p>Outdoor air is modelled, not measured at your address. Commute savings and community participation are illustrative; this app does not measure indoor pollution, health outcomes or safe outdoor hours.</p><p>{VAYUHEARTH_DISCLAIMER}</p><h3>Guidance sources</h3><ul>{GUIDANCE_SOURCES.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a></li>)}</ul><AppButton ref={close} onClick={onClose}>Close</AppButton></dialog>;
}
