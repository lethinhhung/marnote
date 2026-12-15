import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { useNoteTabs } from "./useNoteTabs";
import type { WorkspaceTree } from "../shared/domain/workspace";

const tree: WorkspaceTree = {
  name: "Notes", path: "/notes", entries: [
    { name: "First.md", path: "First.md", kind: "file" },
    { name: "Second.md", path: "Second.md", kind: "file" },
  ],
};

describe("autosave for restored draft without original when switching to automatic", () => {
  beforeEach(() => localStorage.clear());

  it("should schedule autosave for restored draft when switching from manual to automatic", async () => {
    vi.useFakeTimers();
    
    // Simulate a restored draft without original
    const savedData = {
      tabs: ["First.md", "Second.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "restored draft content" },
      originals: {}, // No original saved
      dirty: ["First.md"],
    };
    localStorage.setItem("marnote-tabs:/notes", JSON.stringify(savedData));

    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();
    
    // Start in manual mode
    const { rerender } = renderHook(
      ({ manual }) => useNoteTabs({
        tree, note: { path: "First.md", content: "original saved content" },
        save, select, clear: vi.fn(), manual, askUnsaved: vi.fn(),
      }),
      { initialProps: { manual: true } }
    );

    // Switch to automatic mode
    rerender({ manual: false });
    
    // Advance timers past debounce
    await act(async () => {
      vi.advanceTimersByTime(700);
    });
    
    // Should have called save for the restored draft
    expect(save).toHaveBeenCalledWith("First.md", "restored draft content", "original saved content");
    
    vi.useRealTimers();
  });

  it("should schedule autosave for restored draft when opening in automatic mode", async () => {
    vi.useFakeTimers();
    
    // Simulate a restored draft without original
    const savedData = {
      tabs: ["First.md", "Second.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "restored draft content" },
      originals: {}, // No original saved
      dirty: ["First.md"],
    };
    localStorage.setItem("marnote-tabs:/notes", JSON.stringify(savedData));

    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();
    
    // Start in automatic mode directly
    renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original saved content" },
      save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));

    // Advance timers past debounce
    await act(async () => {
      vi.advanceTimersByTime(700);
    });
    
    // Should have called save for the restored draft
    expect(save).toHaveBeenCalledWith("First.md", "restored draft content", "original saved content");
    
    vi.useRealTimers();
  });
});
