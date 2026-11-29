import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VayuHearthStudio } from "@/components/studio/VayuHearthStudio";
import { AppSelect } from "@/components/ui/Primitives";
import { ImpactChart } from "@/components/studio/ImpactChart";
import { buildCommunityBrief } from "@/components/studio/RippleSimulator";
import { DEFAULT_FORM } from "@/lib/plannerConfig";
import { buildGroundedFallbackPlan } from "@/lib/fallbackPlan";
import { calculateImpactMetrics } from "@/lib/impactCalculator";
const payload = { ...DEFAULT_FORM, city: "Delhi, India", locationId: 1273294, aqiValue: 160 };
const metrics = calculateImpactMetrics(payload);
const plan = buildGroundedFallbackPlan(payload, metrics);
const response = { plan, impactMetrics: metrics, source: "simulation", model: "grounded-rule-engine" };
const air = { query: payload.city, resolvedName: payload.city, locationId: payload.locationId, usAqi: 160, pm25: 56, dataTime: new Date().toISOString(), fetchedAt: new Date().toISOString(), source: "Open-Meteo / CAMS", scale: "US AQI" };
function mockLookup() { return vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
  if (String(url).startsWith("/api/locations")) return new Response(JSON.stringify({ places: [{ id: payload.locationId, name: "Delhi", label: payload.city }] }));
  if (String(url).startsWith("/api/aqi")) return new Response(JSON.stringify(air));
  if (String(url) === "/api/plan") return new Response(JSON.stringify(response));
  throw new Error(`Unexpected request ${url}`);
}); }
async function choosePlace() {
  fireEvent.change(screen.getByRole("combobox", { name: "Search your place" }), { target: { value: "Delhi" } });
  fireEvent.click(await screen.findByRole("option", { name: "Delhi, India" }));
  await screen.findByText("160");
}
beforeEach(() => { window.localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks(); });
describe("Current planner journey", () => {
  it("requires a selected place and a valid reading before enabling generation", async () => {
    mockLookup(); render(<VayuHearthStudio />);
    expect(screen.getByRole("button", { name: /Create my clean-air plan/ })).toBeDisabled();
    expect(screen.getByRole("region", { name: "Outdoor air conditions" })).toHaveTextContent("Awaiting selection");
    await choosePlace();
    expect(screen.getByRole("button", { name: /Create my clean-air plan/ })).toBeEnabled();
    expect(screen.getByRole("region", { name: "Outdoor air conditions" })).toHaveTextContent("Unhealthy");
  });
  it("clears the displayed reading while a new place is typed, and submits only the selected reading", async () => {
    const fetcher = mockLookup(); render(<VayuHearthStudio />); await choosePlace();
    fireEvent.change(screen.getByRole("combobox", { name: "Search your place" }), { target: { value: "Chennai" } });
    expect(screen.getByRole("region", { name: "Outdoor air conditions" })).toHaveTextContent("Awaiting selection");
    expect(screen.getByRole("button", { name: /Create my clean-air plan/ })).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "Search your place" }), { target: { value: "Delhi" } });
    fireEvent.click(await screen.findByRole("option", { name: "Delhi, India" }));
    await screen.findByText("160");
    fireEvent.click(screen.getByRole("button", { name: /Create my clean-air plan/ }));
    await screen.findByText(plan.headline);
    const sent = fetcher.mock.calls.find(([url]) => String(url) === "/api/plan");
    expect(JSON.parse(String(sent?.[1]?.body))).toMatchObject({ city: payload.city, locationId: payload.locationId, aqiValue: 160, aqiSource: "modelled" });
  });
  it("allows family or community selection and shows the simple plan tabs", async () => {
    mockLookup(); render(<VayuHearthStudio />);
    fireEvent.click(screen.getByRole("radio", { name: "Community Mode" }));
    fireEvent.click(screen.getByRole("button", { name: /Personalise further/ }));
    expect(screen.getByLabelText("Participating households")).toBeInTheDocument();
    await choosePlace(); fireEvent.click(screen.getByRole("button", { name: /Create my clean-air plan/ }));
    await screen.findByText(plan.headline);
    fireEvent.click(screen.getByRole("tab", { name: "At home" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent(plan.indoorHacks[0].steps);
    fireEvent.click(screen.getByRole("tab", { name: "Your impact" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("kg CO₂e");
  });
  it("opens and closes the privacy notice", async () => {
    await act(async () => { render(<VayuHearthStudio />); });
    const trigger = screen.getByRole("button", { name: /Privacy & sources/ });
    trigger.focus(); fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
describe("Native controls and transparent impact", () => {
  it("selects an option from the keyboard accessible picker", () => {
    const change = vi.fn(); render(<AppSelect value="a" ariaLabel="Choice" options={[{ value: "a", label: "First" }, { value: "b", label: "Second" }]} onChange={change} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Choice" }));
    fireEvent.click(screen.getByRole("option", { name: "Second" }));
    expect(change).toHaveBeenCalledWith("b");
  });
  it("chart exposes increases as increases", () => {
    render(<ImpactChart items={[{ category: "Test commute", baselineScore: 1, optimizedScore: 2, unit: "kg/week" }]} />);
    expect(screen.getByText("+100%")).toBeInTheDocument(); expect(screen.getByText(/increases estimated/)).toBeInTheDocument();
  });
  it("brief recomputes counts without preserving stale narrative totals", () => {
    const brief = buildCommunityBrief(plan.communityBridge, metrics, 50);
    expect(brief).toContain("50 households"); expect(brief).toContain("300 solo trips/week");
    expect(brief).not.toContain("25 households");
  });
});
