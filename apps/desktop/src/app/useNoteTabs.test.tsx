import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceTree } from "../shared/domain/workspace";
import { useNoteTabs } from "./useNoteTabs";
import { storageKey } from "./noteTabStorage";

const tree: WorkspaceTree = {
  name: "Notes", path: "/notes", entries: [
    { name: "First.md", path: "First.md", kind: "file" },
    { name: "Folder", path: "Folder", kind: "directory", children: [
      { name: "Second.md", path: "Folder/Second.md", kind: "file" },
    ] },
    { name: "Third.md", path: "Third.md", kind: "file" },
  ],
};

function setupTabs(tabs: string[], active: string) {
  localStorage.setItem(storageKey(tree.path), JSON.stringify({
    tabs, recent: tabs, active, drafts: {}, originals: {}, dirty: []
  }));
}

describe("useNoteTabs", () => {
  beforeEach(() => localStorage.clear());

  it("saves the current draft before selecting a tab", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original" },
      save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));
    act(() => result.current.updateDraft("edited"));
    await act(async () => { await result.current.selectTab("Folder/Second.md"); });
    expect(save).toHaveBeenCalledWith("First.md", "edited", "original");
    expect(select).toHaveBeenCalledWith(tree.entries[1].children?.[0]);
  });

  it("keeps the active note open when saving fails", async () => {
    const save = vi.fn().mockResolvedValue(false);
    const select = vi.fn();
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original" },
      save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));
    act(() => result.current.updateDraft("edited"));
    await act(async () => { await result.current.selectTab("Folder/Second.md"); });
    expect(select).not.toHaveBeenCalled();
  });

  it("reorders tabs correctly when dragging a tab forward", () => {
    setupTabs(["First.md", "Folder/Second.md", "Third.md"], "First.md");
    const select = vi.fn();
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original" },
      save: vi.fn(), select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));
    act(() => result.current.reorder("First.md", "Third.md"));
    expect(result.current.tabs).toEqual(["Folder/Second.md", "Third.md", "First.md"]);
  });

  it("reorders tabs correctly when dragging a tab backward", () => {
    setupTabs(["First.md", "Folder/Second.md", "Third.md"], "Third.md");
    const select = vi.fn();
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path: "Third.md", content: "original" },
      save: vi.fn(), select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));
    act(() => result.current.reorder("Third.md", "First.md"));
    expect(result.current.tabs).toEqual(["Third.md", "First.md", "Folder/Second.md"]);
  });

  it("saves only the closed tab's draft when closing a non-active dirty tab in auto mode", async () => {
    const savedData = {
      tabs: ["First.md", "Folder/Second.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "edited first", "Folder/Second.md": "edited second" },
      originals: { "First.md": "original first", "Folder/Second.md": "original second" },
      dirty: ["First.md", "Folder/Second.md"],
    };
    localStorage.setItem(storageKey(tree.path), JSON.stringify(savedData));
    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();
    const note = { path: "First.md", content: "original first" };
    const { result } = renderHook(() => useNoteTabs({
      tree, note, save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));
    select.mockClear();
    await act(async () => {
      await result.current.closeTab("Folder/Second.md");
    });
    expect(save).toHaveBeenCalledWith("Folder/Second.md", "edited second", "original second");
    expect(save).not.toHaveBeenCalledWith("First.md", "edited first", "original first");
    expect(select).not.toHaveBeenCalled();
  });
});
