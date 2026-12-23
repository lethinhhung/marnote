import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { useNoteTabs } from "./useNoteTabs";
import type { WorkspaceTree } from "../shared/domain/workspace";

const tree: WorkspaceTree = {
  name: "Notes", path: "/", entries: [
    { name: "First.md", path: "First.md", kind: "file" },
  ],
};

describe("autosave for restored draft without original when switching to automatic", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should schedule autosave for restored draft when switching from manual to automatic", async () => {
    const savedData = {
      tabs: ["First.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "restored draft content" },
      originals: {},
      dirty: ["First.md"],
    };
    localStorage.setItem("marnote-tabs:/", JSON.stringify(savedData));

    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();

    const { rerender } = renderHook(
      ({ manual }) => useNoteTabs({
        tree, note: { path: "First.md", content: "original saved content" },
        save, select, clear: vi.fn(), manual, askUnsaved: vi.fn(),
      }),
      { initialProps: { manual: true } }
    );

    rerender({ manual: false });

    await act(async () => {
      vi.advanceTimersByTime(700);
    });

    expect(save).toHaveBeenCalledWith("First.md", "restored draft content", "original saved content");
  });

  it("should schedule autosave for restored draft when opening in automatic mode", async () => {
    const savedData = {
      tabs: ["First.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "restored draft content" },
      originals: {},
      dirty: ["First.md"],
    };
    localStorage.setItem("marnote-tabs:/", JSON.stringify(savedData));

    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();

    renderHook(() => useNoteTabs({
      tree, note: { path: "First.md", content: "original saved content" },
      save, select, clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));

    await act(async () => {
      vi.advanceTimersByTime(700);
    });

    expect(save).toHaveBeenCalledWith("First.md", "restored draft content", "original saved content");
  });

  it("saves a restored draft without an original before navigation in automatic mode", async () => {
    const savedData = {
      tabs: ["First.md"],
      recent: ["First.md"],
      active: "First.md",
      drafts: { "First.md": "restored draft content" },
      originals: {},
      dirty: ["First.md"],
    };
    localStorage.setItem("marnote-tabs:/", JSON.stringify(savedData));

    const save = vi.fn().mockResolvedValue(true);
    const select = vi.fn();

    const { result } = renderHook(
      ({ manual }) => useNoteTabs({
        tree, note: { path: "First.md", content: "original saved content" },
        save, select, clear: vi.fn(), manual, askUnsaved: vi.fn(),
      }),
      { initialProps: { manual: false } }
    );

    const saved = await act(async () => {
      return result.current.saveCurrent();
    });

    expect(saved).toBe(true);
    expect(save).toHaveBeenCalledWith("First.md", "restored draft content", "original saved content");
  });
});
