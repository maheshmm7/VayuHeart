"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Uniform UI Primitives enforcing strict visual consistency across every
 * button, input, custom dropdown, card, and badge in VayuHearth.
 */

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md";

interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1E3A8A] text-white border border-[#1E3A8A] hover:bg-[#172554] shadow-xs",
  secondary:
    "bg-[#EA580C] text-white border border-[#EA580C] hover:bg-[#C2410C] shadow-xs",
  outline:
    "bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 hover:border-slate-400",
  ghost:
    "bg-slate-100 text-slate-800 border border-transparent hover:bg-slate-200",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-xs sm:text-sm",
};

export function AppButton({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: AppButtonProps) {
  return (
    <button
      type={type}
      className={`vh-press inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface AppInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function AppInput({ hasError = false, className = "", ...props }: AppInputProps) {
  return (
    <input
      className={`h-10 w-full rounded-[10px] border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 ${
        hasError
          ? "border-red-600 focus-visible:border-red-600 focus-visible:ring-red-600/20"
          : "border-slate-300 focus-visible:border-[#1E3A8A] focus-visible:ring-[#1E3A8A]/20"
      } ${className}`}
      {...props}
    />
  );
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface AppSelectProps<T extends string = string> {
  id?: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
  ariaLabel?: string;
  placement?: "bottom" | "top";
  className?: string;
}

/**
 * Custom accessible listbox dropdown replacing native <select> so trigger and
 * popover menu share uniform Swiss styling, spacing, rounding, and cobalt focus.
 */
export function AppSelect<T extends string = string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  placement = "bottom",
  className = "",
}: AppSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = options.findIndex((o) => o.value === value);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = options[(currentIndex + 1) % options.length];
      if (next) onChange(next.value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = options[(currentIndex - 1 + options.length) % options.length];
      if (prev) onChange(prev.value);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className="vh-press flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-slate-300 bg-white px-3 text-left text-xs font-medium text-slate-900 hover:border-slate-400 focus-visible:outline-none focus-visible:border-[#1E3A8A] focus-visible:ring-2 focus-visible:ring-[#1E3A8A]/20 sm:text-sm"
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
            open ? "rotate-180 text-[#1E3A8A]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className={`absolute left-0 z-40 max-h-56 w-full overflow-auto rounded-[10px] border border-slate-200 bg-white p-1 shadow-lg ${
            placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex h-9 cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2.5 text-xs font-medium transition-colors sm:text-sm ${
                  isSelected
                    ? "bg-[#1E3A8A] text-white"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface AppCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AppCard({ children, className = "" }: AppCardProps) {
  return (
    <div
      className={`rounded-[14px] border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}
