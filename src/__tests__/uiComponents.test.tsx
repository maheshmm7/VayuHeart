import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InitialSplashGate } from "@/components/brand/InitialSplashGate";
import { VayuHearthLoader } from "@/components/brand/VayuHearthLoader";
import { ImpactChart } from "@/components/studio/ImpactChart";
import { VayuHearthStudio } from "@/components/studio/VayuHearthStudio";
import { AppSelect } from "@/components/ui/Primitives";
import { STORAGE_KEY } from "@/lib/storage";

const MOCK_CHENNAI_RESPONSE = {
  source: "simulation",
  model: "grounded-rule-engine",
  impactMetrics: {
    dailyCo2SavedKg: 2.9,
    monthlyCo2SavedKg: 87,
    indoorExposureDropPct: 32,
    soloTripsAvoidedPerWeek: 6,
    methodologyNote: "Conservative estimate.",
  },
  plan: {
    headline: "Chennai Winter Air Plan (AQI 145)",
    riskSummary: "Moderate coastal haze during morning rush.",
    airQualityWindow: {
      bestOutdoorWindow: "11:30 AM - 3:30 PM",
      avoidWindow: "7:00 AM - 9:30 AM",
      inversionNote: "Calm morning air traps vehicle exhaust.",
    },
    dailyRoutine: [
      {
        timeBlock: "Morning",
        title: "Seal Windows",
        action: "Keep street-facing windows closed.",
        impactWhy: "Blocks morning traffic plumes.",
        modeTag: "family",
      },
      {
        timeBlock: "Midday",
        title: "Errand Loop",
        action: "Batch errands.",
        impactWhy: "Cuts cold starts.",
        modeTag: "shared",
      },
      {
        timeBlock: "Evening",
        title: "Exhaust Cooking",
        action: "Run kitchen exhaust.",
        impactWhy: "Lowers indoor PM2.5.",
        modeTag: "family",
      },
    ],
    indoorHacks: [
      {
        title: "Door Draft Sealing",
        effortLevel: "Free (5 min)",
        steps: "Seal bottom gaps.",
        pm25Effect: "Reduces infiltration.",
      },
      {
        title: "Covered Pot Cooking",
        effortLevel: "Free (5 min)",
        steps: "Cover pots when simmering.",
        pm25Effect: "Cuts indoor fumes.",
      },
      {
        title: "Box Fan MERV-13",
        effortLevel: "Low-Cost DIY",
        steps: "Tape MERV-13 to fan.",
        pm25Effect: "Scrubs fine dust.",
      },
    ],
    sustainableAlternatives: [
      {
        currentHabit: "Solo car",
        suggestedSwap: "Carpool",
        feasibilityTip: "Share with neighbors.",
        directImpact: "Saves 87 kg CO2e/month.",
      },
      {
        currentHabit: "Dry broom",
        suggestedSwap: "Damp mop",
        feasibilityTip: "Mop before dusk.",
        directImpact: "Prevents resuspension.",
      },
      {
        currentHabit: "Single errands",
        suggestedSwap: "Midday batching",
        feasibilityTip: "Combine stops.",
        directImpact: "Cuts tailpipe emissions.",
      },
    ],
    communityBridge: {
      actionTitle: "Chennai Clean Air Pact",
      neighborPitch: "Coordinate carpools.",
      sharedSteps: ["No gate idling", "Share school runs"],
    },
    safetyNotice: "Monitor respiratory symptoms.",
    disclaimer: "Informational only.",
  },
};

describe("VayuHearth Brand Logo & Loading Experience", () => {
  it("renders VayuHearthLoader with accessible status role, SVG logo, and progress steps", () => {
    render(
      <VayuHearthLoader
        label="Loading VayuHearth..."
        steps={["Step 1 of 2: Analyzing", "Step 2 of 2: Rendering"]}
      />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("Loading VayuHearth...")).toBeInTheDocument();
    expect(screen.getByText("Hearth")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 2: Analyzing")).toBeInTheDocument();
  });

  it("displays the VayuHearth logo splash while initial page load settles", () => {
    render(
      <InitialSplashGate>
        <div>App Content</div>
      </InitialSplashGate>,
    );
    expect(screen.getByTestId("initial-logo-loader")).toBeInTheDocument();
    expect(screen.getByText("App Content")).toBeInTheDocument();
  });
});

describe("AppSelect Custom Dropdown", () => {
  it("opens custom listbox and selects an option cleanly", () => {
    const handleChange = vi.fn();
    render(
      <AppSelect
        ariaLabel="Winter Smog Pattern"
        value="morning_evening_peak"
        options={[
          { value: "morning_evening_peak", label: "Morning & Evening Cold Inversion Peaks" },
          { value: "all_day_haze", label: "All-Day Trapped Winter Haze" },
        ]}
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: /Winter Smog Pattern/i });
    fireEvent.click(trigger);

    const option = screen.getByRole("option", { name: /All-Day Trapped Winter Haze/i });
    fireEvent.click(option);

    expect(handleChange).toHaveBeenCalledWith("all_day_haze");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});

describe("VayuHearthStudio Persistence, Live AQI & Shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts with no default city, read-only Live AQI, and optional simulation override", () => {
    render(<VayuHearthStudio />);

    const cityInput = screen.getByLabelText(/City or Neighborhood/i) as HTMLInputElement;
    expect(cityInput.value).toBe("");
    expect(screen.getByText(/Live AQI Reading/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Simulated AQI Level/i)).not.toBeInTheDocument();

    const overrideToggle = screen.getByLabelText(/Simulate custom \/ what-if AQI/i);
    fireEvent.click(overrideToggle);
    expect(screen.getByLabelText(/Simulated AQI Level/i)).toBeInTheDocument();
  });

  it("switches cleanly between Family Mode and Community Mode", () => {
    render(<VayuHearthStudio />);

    const familyTab = screen.getByRole("tab", { name: /Family Mode/i });
    const communityTab = screen.getByRole("tab", { name: /Community Mode/i });

    expect(familyTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText(/Household Members/i)).toBeInTheDocument();

    fireEvent.click(communityTab);

    expect(communityTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByLabelText(/Community Type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Participating Households/i)).toBeInTheDocument();
  });

  it("renders focusable error summary when submitting without a valid city", () => {
    render(<VayuHearthStudio />);

    const submitBtn = screen.getByRole("button", { name: /Generate Family Smog Plan/i });
    fireEvent.click(submitBtn);

    expect(screen.getByText(/Please fix:/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/Enter a city or neighborhood name/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("persists generated plan and city across page reload via localStorage and supports Reset", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_CHENNAI_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const { unmount } = render(<VayuHearthStudio />);

    const cityInput = screen.getByLabelText(/City or Neighborhood/i);
    fireEvent.change(cityInput, { target: { value: "Chennai" } });

    fireEvent.click(screen.getByRole("button", { name: /Generate Family Smog Plan/i }));

    expect(await screen.findByText("Chennai Winter Air Plan (AQI 145)")).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain("Chennai");

    // Simulate full browser refresh by unmounting and re-mounting
    unmount();
    render(<VayuHearthStudio />);

    expect(await screen.findByText("Chennai Winter Air Plan (AQI 145)")).toBeInTheDocument();
    expect(screen.queryByText(/Saved locally/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Auto-save ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Offline Simulation/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Context & Setup/i }));
    expect(screen.getByLabelText(/City or Neighborhood/i)).toHaveValue("Chennai");

    // Verify Reset clears saved state
    fireEvent.click(screen.getByRole("button", { name: /Reset/i }));
    expect(screen.getByLabelText(/City or Neighborhood/i)).toHaveValue("");
    expect(screen.queryByText("Chennai Winter Air Plan (AQI 145)")).not.toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it("navigates across single-screen studio tabs cleanly", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_CHENNAI_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<VayuHearthStudio />);
    fireEvent.click(screen.getByRole("button", { name: /Delhi Family \(AQI 360\)/i }));

    expect(await screen.findByText("Chennai Winter Air Plan (AQI 145)")).toBeInTheDocument();
    expect(screen.getByText("Seal Windows")).toBeInTheDocument();
    expect(screen.queryByText("Door Draft Sealing")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Indoor Hacks/i }));
    expect(screen.getByText("Door Draft Sealing")).toBeInTheDocument();
    expect(screen.queryByText("Seal Windows")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Swaps & Impact/i }));
    expect(screen.getByText("Carpool")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Community Pact/i }));
    expect(screen.getByText("Chennai Clean Air Pact")).toBeInTheDocument();

    vi.restoreAllMocks();
  });

  it("renders accessible baseline vs optimized labels in ImpactChart", () => {
    render(
      <ImpactChart
        items={[
          {
            category: "Daily Commute CO2e",
            baselineScore: 3.8,
            optimizedScore: 1.5,
            unit: "kg/day",
          },
        ]}
      />,
    );

    expect(screen.getByText("Daily Commute CO2e")).toBeInTheDocument();
    expect(screen.getByText(/3\.8 kg\/day/)).toBeInTheDocument();
    expect(screen.getByText(/-61%/)).toBeInTheDocument();
    expect(screen.getByText(/1\.5 kg\/day/)).toBeInTheDocument();
  });

  it("opens and closes Terms & Privacy dialog from the persistent footer", () => {
    render(<VayuHearthStudio />);

    const termsBtn = screen.getByRole("button", { name: /Terms & Privacy/i });
    fireEvent.click(termsBtn);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Terms of Use, Privacy & Safety Notice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Understood/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
