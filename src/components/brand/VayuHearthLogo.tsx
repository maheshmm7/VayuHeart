"use client";

import React, { useId } from "react";

interface VayuHearthLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

/**
 * Minimalist Swiss Civic VayuHearth vector mark: a crisp cobalt shield
 * enclosing a warm terracotta hearth dome and flowing clean-air lines.
 */
export function VayuHearthLogo({
  size = 38,
  animated = false,
  className = "",
}: VayuHearthLogoProps) {
  const uid = useId().replace(/:/g, "");
  const shieldId = `vh-swiss-shield-${uid}`;
  const hearthId = `vh-swiss-hearth-${uid}`;
  const ribbonId = `vh-swiss-ribbon-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shieldId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={hearthId} x1="32" y1="28" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="45%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={ribbonId} x1="12" y1="20" x2="52" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="56" height="56" rx="14" fill={`url(#${shieldId})`} />
      <rect
        x="5.5"
        y="5.5"
        width="53"
        height="53"
        rx="12.5"
        stroke="#93C5FD"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />

      <g className={animated ? "vh-animate-hearth" : undefined}>
        <path
          d="M17 49C17 38 23.7 30 32 30C40.3 30 47 38 47 49H17Z"
          fill={`url(#${hearthId})`}
        />
        <path
          d="M25.5 49C25.5 43.8 28.4 40 32 40C35.6 40 38.5 43.8 38.5 49H25.5Z"
          fill="#FFF7ED"
          opacity="0.92"
        />
      </g>

      <path
        d="M13 26.5C20 19.5 28.5 20 35 24.2C40.8 28 46.5 26.5 51.5 21"
        stroke={`url(#${ribbonId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        className={animated ? "vh-animate-ribbon" : undefined}
      />
      <path
        d="M16 34.5C22.5 29.2 29.5 29.8 35.5 32.8C40.8 35.5 45.8 34.5 50 30.5"
        stroke="#BFDBFE"
        strokeWidth="2.4"
        strokeLinecap="round"
        className={animated ? "vh-animate-ribbon" : undefined}
      />

      <circle cx="48.5" cy="16.5" r="3" fill="#FDBA74" />
    </svg>
  );
}

interface VayuHearthBrandProps {
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  showTagline?: boolean;
}

export function VayuHearthBrand({
  size = "md",
  animated = false,
  showTagline = true,
}: VayuHearthBrandProps) {
  const iconSize = size === "sm" ? 34 : size === "lg" ? 52 : 40;
  const titleSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className="inline-flex items-center gap-2.5">
      <VayuHearthLogo size={iconSize} animated={animated} className="shrink-0" />
      <div className="leading-tight">
        <span className={`${titleSize} font-heading font-bold tracking-tight text-slate-900`}>
          Vayu<span className="text-[#EA580C]">Hearth</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium text-slate-500">
            Winter Air Studio
          </p>
        )}
      </div>
    </div>
  );
}
