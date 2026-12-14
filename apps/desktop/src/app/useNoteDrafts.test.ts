import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { useNoteDrafts } from "./useNoteDrafts";
import type { SavedTabs } from "./noteTabStorage";

type Note = { path: string; content: string } | null;

describe("useNoteDrafts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("restores draft without original and allows saving after note loads", async () => {
    const rootPath = "/workspace";
    const notePath = "note.md";

    // Simulate restored draft without original
    const savedData: SavedTabs = {
      tabs: [notePath],
      recent: [notePath],
      active: notePath,
      drafts: { [notePath]: "restored draft" },
      originals: {}, // No original saved
      dirty: [notePath],
    };

    const { result, rerender } = renderHook<ReturnType<typeof useNoteDrafts>, { note: Note }>(
      ({ note }) => useNoteDrafts(rootPath, note),
      { initialProps: { note: null } }
    );

    // Restore drafts (simulating app startup)
    act(() => {
      result.current.restore(rootPath, savedData, new Set([notePath]));
    });

    // At this point, note is null, so draft should be empty
    expect(result.current.draft).toBe("");

    // Now simulate note loading with content
    const noteContent = "original saved content";
    rerender({ note: { path: notePath, content: noteContent } });

    // Draft should be the restored content (since it's dirty and differs from note)
    expect(result.current.draft).toBe("restored draft");
    expect(result.current.dirty).toBe(true);

    // Expected (original) should now be set to the note content
    expect(result.current.expected).toBe(noteContent);

    // Simulate user clicking Save (saveNow would use expected)
    // The save should succeed with the correct original
    expect(result.current.records.originals[notePath]).toBe(noteContent);
  });

  it("restores draft with existing original", async () => {
    const rootPath = "/workspace";
    const notePath = "note.md";

    const savedData: SavedTabs = {
      tabs: [notePath],
      recent: [notePath],
      active: notePath,
      drafts: { [notePath]: "restored draft" },
      originals: { [notePath]: "original saved content" },
      dirty: [notePath],
    };

    const { result, rerender } = renderHook<ReturnType<typeof useNoteDrafts>, { note: Note }>(
      ({ note }) => useNoteDrafts(rootPath, note),
      { initialProps: { note: null } }
    );

    act(() => {
      result.current.restore(rootPath, savedData, new Set([notePath]));
    });

    rerender({ note: { path: notePath, content: "original saved content" } });

    expect(result.current.draft).toBe("restored draft");
    expect(result.current.dirty).toBe(true);
    expect(result.current.expected).toBe("original saved content");
    expect(result.current.records.originals[notePath]).toBe("original saved content");
  });

  it("does not mark clean draft as dirty", async () => {
    const rootPath = "/workspace";
    const notePath = "note.md";

    const savedData: SavedTabs = {
      tabs: [notePath],
      recent: [notePath],
      active: notePath,
      drafts: { [notePath]: "same content" },
      originals: { [notePath]: "same content" },
      dirty: [notePath],
    };

    const { result, rerender } = renderHook<ReturnType<typeof useNoteDrafts>, { note: Note }>(
      ({ note }) => useNoteDrafts(rootPath, note),
      { initialProps: { note: null } }
    );

    act(() => {
      result.current.restore(rootPath, savedData, new Set([notePath]));
    });

    rerender({ note: { path: notePath, content: "same content" } });

    // Draft equals note content, so not dirty
    expect(result.current.draft).toBe("same content");
    expect(result.current.dirty).toBe(false);
  });
});
