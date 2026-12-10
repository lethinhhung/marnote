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

describe("restored draft without original", () => {
  beforeEach(() => localStorage.clear());

  it("should save restored draft when switching tabs", async () => {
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
    
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original saved content" },
      save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));

    // User edits the restored draft
    act(() => result.current.updateDraft("edited restored content"));
    
    // Switch tabs - should save the draft
    await act(async () => { await result.current.selectTab("Second.md"); });
    
    // Should have called save with the original content
    expect(save).toHaveBeenCalledWith("First.md", "edited restored content", "original saved content");
    expect(select).toHaveBeenCalledWith(tree.entries[1]);
  });
});
