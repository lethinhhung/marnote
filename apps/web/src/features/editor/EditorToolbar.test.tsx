import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EditorToolbar } from "./EditorToolbar";

describe("EditorToolbar", () => {
  it("saves a dirty draft in either view and disables formatting without the editor", () => {
    const onSave = vi.fn();
    render(<EditorToolbar editor={null} source={true} dirty saving={false} onSave={onSave} />);
    expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(onSave).toHaveBeenCalledOnce();
  });

  it("disables save when clean or saving", () => {
    const { rerender } = render(<EditorToolbar editor={null} source={false} dirty={false} saving={false} onSave={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Save note" })).toBeDisabled();
    rerender(<EditorToolbar editor={null} source={false} dirty saving onSave={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Save note" })).toBeDisabled();
  });
});
