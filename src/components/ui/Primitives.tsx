"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md";
interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant; size?: ButtonSize; ref?: React.Ref<HTMLButtonElement>; }
export function AppButton({ variant = "primary", size = "md", className = "", type = "button", ...props }: AppButtonProps) {
  return <button type={type} className={`vh-button vh-button-${variant} ${size === "sm" ? "vh-button-sm" : ""} ${className}`} {...props} />;
}
interface AppInputProps extends React.InputHTMLAttributes<HTMLInputElement> { hasError?: boolean; }
export function AppInput({ hasError, className = "", ...props }: AppInputProps) {
  return <input className={`vh-input ${className}`} aria-invalid={hasError || undefined} {...props} />;
}
export interface SelectOption<T extends string = string> { value: T; label: string; }
interface AppSelectProps<T extends string> { id?: string; value: T; options: SelectOption<T>[]; onChange: (value: T) => void; ariaLabel?: string; placement?: "bottom" | "top"; className?: string; }
/** A viewport-aware listbox keeps the same palette and avoids clipping the footer. */
export function AppSelect<T extends string>({ id, value, options, onChange, ariaLabel, className = "" }: AppSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [twoColumns, setTwoColumns] = useState(false);
  const [placement, setPlacement] = useState<React.CSSProperties>({});
  const [portalRoot, setPortalRoot] = useState<Element | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const listId = `${useId().replace(/:/g, "")}-options`;
  const selected = options.findIndex((option) => option.value === value);
  function show() {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const mobile = window.innerWidth <= 700;
    const grid = options.length > 3 && (rect.width >= 300 || mobile);
    const width = mobile && grid ? window.innerWidth - 24 : rect.width;
    const height = Math.min(Math.ceil(options.length / (grid ? 2 : 1)) * 42 + 8, 260, window.innerHeight - 16);
    const below = window.innerHeight - rect.bottom;
    const top = below >= height + 8 ? rect.bottom + 6 : Math.max(8, rect.top - height - 6);
    const left = mobile && grid ? 12 : Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setPlacement({ top, left, width, maxHeight: height });
    setTwoColumns(grid);
    setPortalRoot(trigger.current?.closest("dialog") ?? document.body);
    setActive(Math.max(0, selected));
    setOpen(true);
  }
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!trigger.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false); };
    const closeOnMove = () => setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("resize", closeOnMove);
    window.addEventListener("scroll", closeOnMove, true);
    return () => { document.removeEventListener("pointerdown", closeOutside); window.removeEventListener("resize", closeOnMove); window.removeEventListener("scroll", closeOnMove, true); };
  }, [open]);
  function choose(index: number) { onChange(options[index].value); setOpen(false); trigger.current?.focus(); }
  return <><button ref={trigger} id={id} type="button" role="combobox" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-activedescendant={open ? `${listId}-${active}` : undefined} className={`vh-input vh-select-trigger ${className}`} onClick={() => open ? setOpen(false) : show()} onKeyDown={(event) => {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (!open) show(); else setActive((current) => (current + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length); }
    if (open && event.key === "Home") { event.preventDefault(); setActive(0); }
    if (open && event.key === "End") { event.preventDefault(); setActive(options.length - 1); }
    if (open && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); choose(active); }
  }}><span>{options[selected]?.label ?? options[0]?.label}</span><span className="vh-select-chevron" aria-hidden="true">⌄</span></button>
    {open && portalRoot && createPortal(<ul ref={menu} id={listId} role="listbox" aria-label={ariaLabel} aria-labelledby={ariaLabel ? undefined : id ? `${id}-label` : undefined} className={`vh-select-menu ${twoColumns ? "vh-select-menu-grid" : ""}`} style={placement}>{options.map((option, index) => <li key={option.value} id={`${listId}-${index}`} role="option" aria-selected={option.value === value} className={active === index ? "active" : ""} onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => choose(index)}>{option.label}</li>)}</ul>, portalRoot)}
  </>;
}
export function AppCard({ children, className = "" }: { children: React.ReactNode; className?: string }) { return <div className={`vh-card ${className}`}>{children}</div>; }
