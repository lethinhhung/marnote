import { renderHook } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceTree } from "../shared/domain/workspace";
import type { SavedTabs } from "./noteTabStorage";
import { storageKey } from "./noteTabStorage";
import { useNoteTabPersistence } from "./useNoteTabPersistence";

type DraftRecords = { values: Record<string, string>; originals: Record<string, string>; dirty: Set<string> };

const tree: WorkspaceTree = {
  name: "Notes", path: "/notes", entries: [
    { name: "First.md", path: "First.md", kind: "file" },
    { name: "Folder", path: "Folder", kind: "directory", children: [
      { name: "Second.md", path: "Folder/Second.md", kind: "file" },
    ] },
    { name: "Third.md", path: "Third.md", kind: "file" },
  ],
};

function renderBody({
  path = "First.md",
  noteContent = "original",
  saved = { tabs: ["First.md"], recent: ["First.md"], active: "First.md", drafts: {}, originals: {}, dirty: [] },
  records = { values: {}, originals: {}, dirty: new Set<string>() },
  revision = 0,
}: { path?: string; noteContent?: string; saved?: SavedTabs; records?: DraftRecords; revision?: number } = {}) {
  localStorage.setItem(storageKey(tree.path), JSON.stringify(saved));
  const restore = vi.fn();
  const select = vi.fn();
  const { result } = renderHook(() => {
    const recent = React.useRef<string[]>([]);
    const lastActive = React.useRef("");
    const [tabs, setTabs] = React.useState<string[]>([]);
    useNoteTabPersistence({ tree, tabs, setTabs, path, noteContent, records, revision, restore, recent, lastActive, select });
    return { tabs, restore, select, recent, lastActive, records };
  });
  return { result, restore, select };
}

describe("useNoteTabPersistence", () => {
  beforeEach(() => localStorage.clear());

  it("restores tabs, drafts, recent, lastActive, and selects the active note on load", () => {
    localStorage.setItem(storageKey(tree.path), JSON.stringify({
      tabs: ["First.md", "Folder/Second.md"], recent: ["Folder/Second.md", "First.md"], active: "First.md",
      drafts: { "First.md": "saved draft" }, originals: { "First.md": "original" }, dirty: ["First.md"],
    }));
    const restore = vi.fn();
    const select = vi.fn();
    const { result } = renderHook(() => {
      const recent = React.useRef<string[]>([]);
      const lastActive = React.useRef("");
      const [tabs, setTabs] = React.useState<string[]>([]);
      const records = { values: { "First.md": "saved draft" }, originals: { "First.md": "original" }, dirty: new Set<string>(["First.md"]) };
      useNoteTabPersistence({ tree, tabs, setTabs, path: "First.md", noteContent: "original", records, revision: 0, restore, recent, lastActive, select });
      return { tabs, restore, select, recent, lastActive, records };
    });
    expect(restore).toHaveBeenCalled();
    expect(select).toHaveBeenCalledWith(tree.entries[0]);
    expect(select).toHaveBeenCalledTimes(1);
    expect(result.current.tabs).toEqual(["First.md", "Folder/Second.md"]);
    expect(result.current.recent.current).toEqual(["Folder/Second.md", "First.md"]);
    expect(result.current.lastActive.current).toBe("First.md");
  });

  it("filters out tabs that no longer exist in the workspace", () => {
    const { result } = renderBody({ saved: { tabs: ["First.md", "Gone.md"], recent: [], active: "", drafts: {}, originals: {}, dirty: [] } });
    expect(result.current.tabs).toEqual(["First.md"]);
  });

  it("adds the open note path to tabs when it is not already present", () => {
    const { result } = renderBody({ path: "Folder/Second.md", noteContent: "x" });
    expect(result.current.tabs).toContain("Folder/Second.md");
  });

  it("does not duplicate the open note path when already in tabs", () => {
    const { result } = renderBody({ path: "First.md", noteContent: "x" });
    expect(result.current.tabs).toEqual(["First.md"]);
  });

  it("does not load anything when there is no tree", () => {
    const restore = vi.fn();
    const select = vi.fn();
    const { result } = renderHook(() => {
      const recent = React.useRef<string[]>([]);
      const lastActive = React.useRef("");
      const [tabs, setTabs] = React.useState<string[]>([]);
      useNoteTabPersistence({ tree: null, tabs, setTabs, path: "", noteContent: undefined, records: { values: {}, originals: {}, dirty: new Set() }, revision: 0, restore, recent, lastActive, select });
      return { tabs, restore, select };
    });
    expect(restore).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(result.current.tabs).toEqual([]);
  });
});
