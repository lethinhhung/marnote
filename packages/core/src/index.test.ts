import { describe, expect, it } from "vitest";
import {
  getWelcomeMessage,
  ancestorPaths,
  isSameOrDescendant,
  parentPath,
  rebasePath,
} from "./index.js";

describe("getWelcomeMessage", () => {
  it("returns a short introduction to Marnote", () => {
    expect(getWelcomeMessage()).toContain("notes");
  });
});

describe("workspace path helpers", () => {
  describe("parentPath", () => {
    it("returns the parent folder of a nested path", () => {
      expect(parentPath("notes/today.md")).toBe("notes");
      expect(parentPath("notes/deep/today.md")).toBe("notes/deep");
    });

    it("returns an empty string for root-level and empty paths", () => {
      expect(parentPath("today.md")).toBe("");
      expect(parentPath("")).toBe("");
    });
  });

  describe("isSameOrDescendant", () => {
    it("returns true when the path equals or is beneath the root", () => {
      expect(isSameOrDescendant("notes", "notes")).toBe(true);
      expect(isSameOrDescendant("notes/today.md", "notes")).toBe(true);
    });

    it("returns false for unrelated or sibling-looking paths", () => {
      expect(isSameOrDescendant("other/today.md", "notes")).toBe(false);
      expect(isSameOrDescendant("notes-old/today.md", "notes")).toBe(false);
    });
  });

  describe("rebasePath", () => {
    it("rebases a descendant path from source to destination root", () => {
      expect(rebasePath("notes/today.md", "notes/today.md", "archive/today.md")).toBe("archive/today.md");
      expect(rebasePath("notes/project/today.md", "notes", "archive")).toBe("archive/project/today.md");
    });

    it("leaves unrelated paths unchanged", () => {
      expect(rebasePath("other/today.md", "notes", "archive")).toBe("other/today.md");
      expect(rebasePath("notes-old/today.md", "notes", "archive")).toBe("notes-old/today.md");
    });
  });

  describe("ancestorPaths", () => {
    it("returns every ancestor folder prefix, excluding the leaf", () => {
      expect(ancestorPaths("notes/deep/today.md")).toEqual(["notes", "notes/deep"]);
      expect(ancestorPaths("a/b/c/d.md")).toEqual(["a", "a/b", "a/b/c"]);
    });

    it("includes the leaf path itself when includeLeaf is true", () => {
      expect(ancestorPaths("notes/today.md", true)).toEqual(["notes", "notes/today.md"]);
      expect(ancestorPaths("a/b/c.md", true)).toEqual(["a", "a/b", "a/b/c.md"]);
    });

    it("returns an empty array for root-level or empty paths", () => {
      expect(ancestorPaths("today.md")).toEqual([]);
      expect(ancestorPaths("")).toEqual([]);
      expect(ancestorPaths("today.md", true)).toEqual(["today.md"]);
    });
  });
});
