import React from "react";
import axe from "axe-core";
import { act, cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VayuHearthStudio } from "@/components/studio/VayuHearthStudio";
beforeEach(() => { window.localStorage.clear(); document.documentElement.lang = "en-GB"; document.title = "VayuHearth"; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function scan() {
  // jsdom has no visual layout. Contrast and actual focus containment require separate browser checks.
  const result = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } } });
  expect(result.violations.map((issue) => ({ id: issue.id, nodes: issue.nodes.map((node) => node.target) }))).toEqual([]);
}
describe("Automated accessibility (non-visual rules)", () => {
  it("setup has labelled controls and valid semantics", async () => {
    await act(async () => { render(<VayuHearthStudio />); });
    await scan();
  });
  it("community and optional setup controls have valid semantics", async () => {
    await act(async () => { render(<VayuHearthStudio />); });
    fireEvent.click(screen.getByRole("radio", { name: "Community Mode" }));
    fireEvent.click(screen.getByRole("button", { name: /Personalise further/ }));
    await scan();
  });
  it("privacy dialog has valid semantics", async () => {
    await act(async () => { render(<VayuHearthStudio />); });
    fireEvent.click(screen.getByRole("button", { name: /Privacy & sources/ }));
    await scan();
  });
});
