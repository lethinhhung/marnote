import { describe, expect, it } from "vitest";
import type { Entry } from "../workspaceTypes";
import { resolveDrop, rowDropTarget } from "./treeDropTarget";

const entry = (path: string, kind: Entry["kind"] = "file", children?: Entry[]): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind,
  ...(children ? { children } : {}),
});

const entries: Entry[] = [
  entry("notes", "directory", [
    entry("notes/a.md"),
    entry("notes/b.md"),
    entry("notes/c.md"),
    entry("notes/sub", "directory"),
  ]),
  entry("archive", "directory"),
];

const treeBounds = { left: 0, top: 0, right: 1000, bottom: 800 };
const rowBounds = { top: 100, height: 40 };

describe("resolveDrop", () => {
  it("returns none when the pointer is outside the tree bounds", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "notes/b.md", rowKind: "file", rowBounds,
      clientX: -1, clientY: 100, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "none" });
  });

  it("reorders a file above a sibling in the same folder under manual sort", () => {
    expect(resolveDrop({
      activePath: "notes/c.md", rowPath: "notes/b.md", rowKind: "file", rowBounds,
      clientX: 100, clientY: 100, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "reorder", parent: "notes", paths: ["notes/a.md", "notes/c.md", "notes/b.md", "notes/sub"] });
  });

  it("moves a file to the bottom of its folder when dropped below the midpoint", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "notes/c.md", rowKind: "file", rowBounds,
      clientX: 100, clientY: 130, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "reorder", parent: "notes", paths: ["notes/b.md", "notes/c.md", "notes/a.md", "notes/sub"] });
  });

  it("reorders a directory dropped at a row edge instead of moving into itself", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "notes/sub", rowKind: "directory", rowBounds,
      clientX: 100, clientY: 100, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "reorder", parent: "notes", paths: ["notes/b.md", "notes/c.md", "notes/a.md", "notes/sub"] });
  });

  it("moves a directory dropped in the middle of a row into that folder", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "notes/sub", rowKind: "directory", rowBounds,
      clientX: 100, clientY: 120, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "move", destination: "notes/sub/a.md", folder: "notes/sub" });
  });

  it("moves a note into a folder target", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "archive", rowKind: "directory", rowBounds,
      clientX: 100, clientY: 100, treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "move", destination: "archive/a.md", folder: "archive" });
  });

  it("moves a note into a file target's parent folder", () => {
    expect(resolveDrop({
      activePath: "archive/x.md", rowPath: "notes/b.md", rowKind: "file", rowBounds,
      clientX: 100, clientY: 100, treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "move", destination: "notes/x.md", folder: "notes" });
  });

  it("returns none when dropping onto itself", () => {
    expect(resolveDrop({
      activePath: "notes/a.md", rowPath: "notes/a.md", rowKind: "file", rowBounds,
      clientX: 100, clientY: 100, treeBounds, sort: "manual", entries, manualOrder: {}, blankFolder: "",
    })).toEqual({ type: "none" });
  });
});

describe("rowDropTarget", () => {
  it("returns an empty string when there is no target row", () => {
    expect(rowDropTarget("notes/a.md", "", undefined, "manual")).toBe("");
  });

  it("returns the row path when a manual same-folder reorder is available", () => {
    expect(rowDropTarget("notes/a.md", "notes/b.md", "file", "manual")).toBe("notes/b.md");
  });

  it("returns the row path when the item can be moved into the target folder", () => {
    expect(rowDropTarget("notes/a.md", "archive", "directory", "name")).toBe("archive");
  });

  it("returns an empty string when the target is the dragged item itself", () => {
    expect(rowDropTarget("notes/a.md", "notes/a.md", "file", "manual")).toBe("");
  });
});
