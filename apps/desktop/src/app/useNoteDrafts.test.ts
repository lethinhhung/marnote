import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useNoteDrafts } from "./useNoteDrafts";
import type { SavedTabs } from "./noteTabStorage";

const props = {
  root: "notes",
  note: { path: "notes/note.md", content: "original" },
};

const saved = (overrides?: Partial<SavedTabs>): SavedTabs => ({
  tabs: [],
  recent: [],
  active: "",
  drafts: {},
  originals: {},
  dirty: [],
  ...overrides,
});

describe("useNoteDrafts", () => {
  it("shows the note content and reports clean when nothing has changed", () => {
    const { result } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    expect(result.current.draft).toBe("original");
    expect(result.current.dirty).toBe(false);
    expect(result.current.expected).toBeUndefined();
  });

  it("tracks a draft as dirty after an edit and clears it when reverting to the original", () => {
    const { result, rerender } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    act(() => {
      result.current.restore("notes", saved(), new Set(["notes/note.md"]));
    });
    rerender(props);

    act(() => {
      result.current.updateDraft("edited");
    });

    expect(result.current.records.dirty.has("notes/note.md")).toBe(true);
    expect(result.current.records.values["notes/note.md"]).toBe("edited");
    expect(result.current.records.originals["notes/note.md"]).toBe("original");
    expect(result.current.draft).toBe("edited");
    expect(result.current.dirty).toBe(true);

    act(() => {
      result.current.updateDraft("original");
    });

    expect(result.current.records.dirty.has("notes/note.md")).toBe(false);
    expect(result.current.draft).toBe("original");
    expect(result.current.dirty).toBe(false);
  });

  it("ignores edits when the note's workspace does not match rootPath", () => {
    const { result } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    act(() => {
      result.current.updateDraft("edited");
    });

    expect(result.current.records.dirty.has("notes/note.md")).toBe(false);
    expect(result.current.draft).toBe("original");
    expect(result.current.dirty).toBe(false);
  });

  it("restores drafts for available notes and skips unavailable or unchanged ones", () => {
    const { result, rerender } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    act(() => {
      result.current.restore(
        "notes",
        saved({
          drafts: { "notes/a.md": "draft A", "notes/b.md": "same" },
          originals: { "notes/a.md": "orig A", "notes/b.md": "same" },
          dirty: ["notes/a.md", "notes/b.md"],
        }),
        new Set(["notes/a.md"]),
      );
    });
    rerender(props);

    expect(result.current.records.values["notes/a.md"]).toBe("draft A");
    expect(result.current.records.originals["notes/a.md"]).toBe("orig A");
    expect(result.current.records.dirty.has("notes/a.md")).toBe(true);
    expect(result.current.records.values["notes/b.md"]).toBeUndefined();
    expect(result.current.records.dirty.has("notes/b.md")).toBe(false);
  });

  it("acceptExternal replaces the draft and clears dirty when not keeping the draft", () => {
    const { result, rerender } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    act(() => {
      result.current.restore("notes", saved(), new Set(["notes/note.md"]));
    });
    rerender(props);

    act(() => {
      result.current.updateDraft("edited");
    });
    act(() => {
      result.current.acceptExternal("disk content", false);
    });

    expect(result.current.records.values["notes/note.md"]).toBe("disk content");
    expect(result.current.records.originals["notes/note.md"]).toBe("disk content");
    expect(result.current.records.dirty.has("notes/note.md")).toBe(false);
    // With no dirty draft, `draft` falls back to the note content.
    expect(result.current.draft).toBe("original");
  });

  it("acceptExternal keeps the draft but updates the original when keeping the draft", () => {
    const { result, rerender } = renderHook(
      ({ root, note }) => useNoteDrafts(root, note),
      { initialProps: props },
    );

    act(() => {
      result.current.restore("notes", saved(), new Set(["notes/note.md"]));
    });
    rerender(props);

    act(() => {
      result.current.updateDraft("edited");
    });
    act(() => {
      result.current.acceptExternal("disk content", true);
    });

    expect(result.current.records.values["notes/note.md"]).toBe("edited");
    expect(result.current.records.originals["notes/note.md"]).toBe("disk content");
    expect(result.current.records.dirty.has("notes/note.md")).toBe(true);
    expect(result.current.draft).toBe("edited");
  });
});
