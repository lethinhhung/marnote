import { findEntry, storageKey } from "./noteTabStorage";
import type { Entry } from "../shared/domain/workspace";
import { describe, it, expect } from "vitest";

describe("noteTabStorage", () => {
  const root = "/test/workspace";

  describe("storageKey", () => {
    it("generates correct key format", () => {
      expect(storageKey(root)).toBe("marnote-tabs:/test/workspace");
    });
  });

  describe("findEntry", () => {
    const entries: Entry[] = [
      {
        name: "root",
        path: "/test/workspace",
        kind: "directory",
        children: [
          { name: "file1.md", path: "/test/workspace/file1.md", kind: "file" },
          {
            name: "folder",
            path: "/test/workspace/folder",
            kind: "directory",
            children: [
              { name: "nested.md", path: "/test/workspace/folder/nested.md", kind: "file" },
            ],
          },
        ],
      },
    ];

    it("finds entry at root level", () => {
      const result = findEntry(entries, "/test/workspace/file1.md");
      expect(result).toEqual({ name: "file1.md", path: "/test/workspace/file1.md", kind: "file" });
    });

    it("finds entry in nested folder", () => {
      const result = findEntry(entries, "/test/workspace/folder/nested.md");
      expect(result).toEqual({ name: "nested.md", path: "/test/workspace/folder/nested.md", kind: "file" });
    });

    it("finds directory entry", () => {
      const result = findEntry(entries, "/test/workspace/folder");
      expect(result).toEqual({
        name: "folder",
        path: "/test/workspace/folder",
        kind: "directory",
        children: [{ name: "nested.md", path: "/test/workspace/folder/nested.md", kind: "file" }],
      });
    });

    it("returns undefined for non-existent path", () => {
      const result = findEntry(entries, "/test/workspace/missing.md");
      expect(result).toBeUndefined();
    });

    it("returns undefined for empty entries array", () => {
      const result = findEntry([], "/test/workspace/file1.md");
      expect(result).toBeUndefined();
    });

    it("returns undefined when entries is undefined", () => {
      const result = findEntry(undefined, "/test/workspace/file1.md");
      expect(result).toBeUndefined();
    });
  });
});
