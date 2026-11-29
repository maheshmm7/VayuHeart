import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ContentDeck } from "@/components/studio/ContentDeck";

describe("Paged content navigation", () => {
  it("exposes every section without mounting hidden duplicate controls and focuses the new region", () => {
    render(<ContentDeck label="Guide" pages={[{ title: "First", content: <p>First advice</p> }, { title: "Second", content: <p>Second advice</p> }]} />);
    expect(screen.getByRole("button", { name: "Previous section" })).toBeDisabled();
    expect(screen.queryByText("Second advice")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next section" }));
    expect(screen.getByRole("region", { name: "Second" })).toHaveFocus();
    expect(screen.getByText("Second advice")).toBeVisible();
    expect(screen.queryByText("First advice")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next section" })).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "Guide section" }), { target: { value: "0" } });
    expect(screen.getByText("First advice")).toBeVisible();
  });
});
