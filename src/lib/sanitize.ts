/**
 * Utilities for input sanitization and AQI severity classification.
 */

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;
const DELIMITER_INJECTION_REGEX = /(<<<|>>>|<\|im_start\|>|<\|im_end\|>)/gi;

/**
 * Strips control characters and prompt-delimiter tokens from untrusted text,
 * collapses whitespace, and enforces a strict maximum character length.
 */
export function sanitizeText(raw: string, maxLength = 120): string {
  return raw
    .replace(CONTROL_CHARS_REGEX, " ")
    .replace(DELIMITER_INJECTION_REGEX, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export interface AqiSeverityMeta {
  band: "moderate" | "unhealthy_sensitive" | "unhealthy" | "very_unhealthy" | "severe";
  label: string;
  shortLabel: string;
  badgeTone: "amber" | "orange" | "red" | "purple";
  advisory: string;
}

/**
 * Classifies an AQI value into standard risk bands with human-readable guidance.
 */
export function getAqiSeverity(aqi: number): AqiSeverityMeta {
  if (aqi <= 100) {
    return {
      band: "moderate",
      label: "Moderate",
      shortLabel: "Moderate",
      badgeTone: "amber",
      advisory: "Sensitive groups should limit prolonged peak-hour outdoor exertion.",
    };
  }
  if (aqi <= 150) {
    return {
      band: "unhealthy_sensitive",
      label: "Unhealthy for Sensitive Groups",
      shortLabel: "Sensitive Risk",
      badgeTone: "orange",
      advisory: "Children, seniors, and respiratory patients should shift outdoors to midday.",
    };
  }
  if (aqi <= 200) {
    return {
      band: "unhealthy",
      label: "Unhealthy",
      shortLabel: "Unhealthy",
      badgeTone: "orange",
      advisory: "Active smog conditions; prioritize indoor filtration and low-emission transit.",
    };
  }
  if (aqi <= 300) {
    return {
      band: "very_unhealthy",
      label: "Very Unhealthy",
      shortLabel: "Very Unhealthy",
      badgeTone: "red",
      advisory: "Severe winter haze; avoid outdoor exercise and seal indoor air leaks.",
    };
  }
  return {
    band: "severe",
    label: "Severe / Hazardous",
    shortLabel: "Severe",
    badgeTone: "purple",
    advisory: "Emergency-grade smog; keep vulnerable residents indoors with active air cleaning.",
  };
}
