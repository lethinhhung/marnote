import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useNoteDrafts } from "./useNoteDrafts";
import type { SavedTabs } from "./noteTabStorage";

const note = { path: "notes/a.md", content: "hello" };

const emptySaved: SavedTabs = { tabs: [], recent: [], active: "", drafts: {}, originals: {}, dirty: [] };

const render = (rootPath: string, note: { path: string; content: string } | null) =>
  renderHook(() => useNoteDrafts(rootPath, note));

describe("useNoteDrafts", () => {
  it("exposes the note content as the draft when nothing is dirty", () => {
    const { result } = render("root", note);
    expect(result.current.draft).toBe("hello");
    expect(result.current.dirty).toBe(false);
    expect(result.current.expected).toBeUndefined();
  });

  it("marks the draft dirty and tracks the original when the content changes", () => {
    const { result } = render("root", note);
    act(() => {
      result.current.restore("root", emptySaved, new Set());
    });
    act(() => {
      result.current.updateDraft("changed");
    });
    expect(result.current.draft).toBe("changed");
    expect(result.current.dirty).toBe(true);
    expect(result.current.expected).toBe("hello");
  });

  it("clears the dirty flag when the draft matches the note content again", () => {
    const { result } = render("root", note);
    act(() => {
      result.current.restore("root", emptySaved, new Set());
    });
    act(() => {
      result.current.updateDraft("changed");
      result.current.updateDraft("hello");
    });
    expect(result.current.draft).toBe("hello");
    expect(result.current.dirty).toBe(false);
  });

  it("restores saved drafts for available paths and marks them dirty", () => {
    const { result } = render("root", note);
    const saved: SavedTabs = {
      tabs: [], recent: [], active: "notes/a.md",
      drafts: { "notes/a.md": "saved draft" },
      originals: { "notes/a.md": "original" },
      dirty: ["notes/a.md"],
    };
    act(() => {
      result.current.restore("root", saved, new Set(["notes/a.md"]));
      result.current.refresh();
    });
    expect(result.current.draft).toBe("saved draft");
    expect(result.current.dirty).toBe(true);
    expect(result.current.expected).toBe("original");
  });

  it("does not restore a draft for a path that is no longer available", () => {
    const { result } = render("root", note);
    const saved: SavedTabs = {
      tabs: [], recent: [], active: "notes/a.md",
      drafts: { "notes/a.md": "saved draft" },
      originals: { "notes/a.md": "original" },
      dirty: ["notes/a.md"],
    };
    act(() => {
      result.current.restore("root", saved, new Set());
    });
    expect(result.current.draft).toBe("hello");
    expect(result.current.dirty).toBe(false);
  });

  it("acceptExternal clears the draft and updates expected when not keeping it", () => {
    const { result } = render("root", note);
    act(() => {
      result.current.restore("root", emptySaved, new Set());
    });
    act(() => {
      result.current.updateDraft("changed");
    });
    expect(result.current.draft).toBe("changed");
    act(() => {
      result.current.acceptExternal("external", false);
    });
    expect(result.current.draft).toBe("hello");
    expect(result.current.dirty).toBe(false);
    expect(result.current.expected).toBe("external");
  });
});
