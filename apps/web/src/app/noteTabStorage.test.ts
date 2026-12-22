import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import type { Entry } from "../shared/domain/workspace";
import { findEntry, notePaths, persistTabs, readSaved, storageKey, type SavedTabs } from "./noteTabStorage";

const root = "/test/workspace";
const key = storageKey(root);

describe("noteTabStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe("storageKey", () => {
    it("generates the namespaced storage key for a workspace root", () => {
      expect(storageKey(root)).toBe("marnote-tabs:/test/workspace");
    });
  });

  describe("findEntry", () => {
    const entries: Entry[] = [
      {
        name: "root",
        path: root,
        kind: "directory",
        children: [
          { name: "file1.md", path: `${root}/file1.md`, kind: "file" },
          {
            name: "folder",
            path: `${root}/folder`,
            kind: "directory",
            children: [
              { name: "nested.md", path: `${root}/folder/nested.md`, kind: "file" },
            ],
          },
        ],
      },
    ];

    it("finds an entry at root level", () => {
      const result = findEntry(entries, `${root}/file1.md`);
      expect(result).toEqual({ name: "file1.md", path: `${root}/file1.md`, kind: "file" });
    });

    it("finds an entry in a nested folder", () => {
      const result = findEntry(entries, `${root}/folder/nested.md`);
      expect(result).toEqual({ name: "nested.md", path: `${root}/folder/nested.md`, kind: "file" });
    });

    it("finds a directory entry", () => {
      const result = findEntry(entries, `${root}/folder`);
      expect(result).toEqual({
        name: "folder",
        path: `${root}/folder`,
        kind: "directory",
        children: [{ name: "nested.md", path: `${root}/folder/nested.md`, kind: "file" }],
      });
    });

    it("returns undefined for a non-existent path", () => {
      expect(findEntry(entries, `${root}/missing.md`)).toBeUndefined();
    });

    it("returns undefined for empty entries", () => {
      expect(findEntry([], `${root}/file1.md`)).toBeUndefined();
    });

    it("returns undefined when entries is undefined", () => {
      expect(findEntry(undefined, `${root}/file1.md`)).toBeUndefined();
    });
  });

  describe("notePaths", () => {
    const entries: Entry[] = [
      {
        name: "root",
        path: root,
        kind: "directory",
        children: [
          { name: "file1.md", path: `${root}/file1.md`, kind: "file" },
          { name: "file2.txt", path: `${root}/file2.txt`, kind: "file" },
          {
            name: "folder",
            path: `${root}/folder`,
            kind: "directory",
            children: [
              { name: "nested.md", path: `${root}/folder/nested.md`, kind: "file" },
              { name: "deep.txt", path: `${root}/folder/deep.txt`, kind: "file" },
              {
                name: "subfolder",
                path: `${root}/folder/subfolder`,
                kind: "directory",
                children: [{ name: "deep.md", path: `${root}/folder/subfolder/deep.md`, kind: "file" }],
              },
            ],
          },
        ],
      },
    ];

    it("flattens every file path from the tree", () => {
      expect(notePaths(entries)).toEqual([
        `${root}/file1.md`,
        `${root}/file2.txt`,
        `${root}/folder/nested.md`,
        `${root}/folder/deep.txt`,
        `${root}/folder/subfolder/deep.md`,
      ]);
    });

    it("returns an empty array for empty entries", () => {
      expect(notePaths([])).toEqual([]);
    });

    it("returns an empty array when entries is undefined", () => {
      expect(notePaths(undefined)).toEqual([]);
    });

    it("returns an empty array for directories without children", () => {
      const empty: Entry[] = [{ name: "empty", path: `${root}/empty`, kind: "directory", children: [] }];
      expect(notePaths(empty)).toEqual([]);
    });
  });

  describe("readSaved", () => {
    it("returns default empty state when localStorage has nothing saved", () => {
      expect(readSaved(root)).toEqual({ tabs: [], recent: [], active: "", drafts: {}, originals: {}, dirty: [] });
    });

    it("parses valid saved tabs data", () => {
      const savedData: SavedTabs = {
        tabs: [`${root}/file1.md`, `${root}/file2.md`],
        recent: [`${root}/file1.md`],
        active: `${root}/file1.md`,
        drafts: { [`${root}/file1.md`]: "draft content" },
        originals: { [`${root}/file1.md`]: "original content" },
        dirty: [`${root}/file1.md`],
      };
      localStorage.setItem(key, JSON.stringify(savedData));

      expect(readSaved(root)).toEqual(savedData);
    });

    it("handles valid data with missing optional fields", () => {
      localStorage.setItem(key, JSON.stringify({ tabs: [`${root}/file1.md`], active: `${root}/file1.md` }));

      const result = readSaved(root);
      expect(result.tabs).toEqual([`${root}/file1.md`]);
      expect(result.active).toBe(`${root}/file1.md`);
      expect(result.recent).toEqual([]);
      expect(result.drafts).toEqual({});
      expect(result.originals).toEqual({});
      expect(result.dirty).toEqual([]);
    });

    it("handles malformed JSON gracefully", () => {
      localStorage.setItem(key, "not valid json");

      expect(readSaved(root)).toEqual({ tabs: [], recent: [], active: "", drafts: {} });
    });

    it("handles an empty string in localStorage", () => {
      localStorage.setItem(key, "");

      expect(readSaved(root)).toEqual({ tabs: [], recent: [], active: "", drafts: {}, originals: {}, dirty: [] });
    });

    it("handles a non-array tabs field", () => {
      localStorage.setItem(key, JSON.stringify({ tabs: "not-an-array", active: `${root}/file1.md` }));

      const result = readSaved(root);
      expect(result.tabs).toEqual([]);
      expect(result.active).toBe(`${root}/file1.md`);
    });

    it("handles a non-string active field", () => {
      localStorage.setItem(key, JSON.stringify({ tabs: [`${root}/file1.md`], active: 123 }));

      const result = readSaved(root);
      expect(result.tabs).toEqual([`${root}/file1.md`]);
      expect(result.active).toBe("");
    });

    it("handles a non-object drafts field", () => {
      localStorage.setItem(key, JSON.stringify({ drafts: "not-an-object" }));

      expect(readSaved(root).drafts).toEqual({});
    });

    it("handles a non-object originals field", () => {
      localStorage.setItem(key, JSON.stringify({ originals: "not-an-object" }));

      expect(readSaved(root).originals).toEqual({});
    });

    it("handles a non-array dirty field", () => {
      localStorage.setItem(key, JSON.stringify({ dirty: "not-an-array" }));

      expect(readSaved(root).dirty).toEqual([]);
    });

    it("handles a non-array recent field", () => {
      localStorage.setItem(key, JSON.stringify({ recent: "not-an-array" }));

      expect(readSaved(root).recent).toEqual([]);
    });

    it("handles a null localStorage value", () => {
      localStorage.setItem(key, "null");

      expect(readSaved(root)).toEqual({ tabs: [], recent: [], active: "", drafts: {} });
    });

    it("handles localStorage throwing on getItem", () => {
      const originalGetItem = localStorage.getItem;
      localStorage.getItem = vi.fn(() => {
        throw new Error("storage error");
      });

      try {
        expect(readSaved(root)).toEqual({ tabs: [], recent: [], active: "", drafts: {}, originals: {}, dirty: [] });
      } finally {
        localStorage.getItem = originalGetItem;
      }
    });
  });

  describe("persistTabs", () => {
    it("serializes and stores tabs data in localStorage", () => {
      persistTabs(
        root,
        [`${root}/file1.md`],
        `${root}/file1.md`,
        { [`${root}/file1.md`]: "draft" },
        { [`${root}/file1.md`]: "original" },
        new Set([`${root}/file1.md`]),
        [`${root}/file1.md`],
      );

      const stored = localStorage.getItem(key);
      expect(stored).not.toBeNull();

      const parsed = JSON.parse(stored!);
      expect(parsed).toEqual({
        tabs: [`${root}/file1.md`],
        recent: [`${root}/file1.md`],
        active: `${root}/file1.md`,
        drafts: { [`${root}/file1.md`]: "draft" },
        originals: { [`${root}/file1.md`]: "original" },
        dirty: [`${root}/file1.md`],
      });
    });

    it("converts the dirty Set to an array", () => {
      persistTabs(root, [], "", {}, {}, new Set(["/a", "/b", "/c"]), []);

      const stored = JSON.parse(localStorage.getItem(key)!);
      expect(stored.dirty).toEqual(["/a", "/b", "/c"]);
      expect(Array.isArray(stored.dirty)).toBe(true);
    });

    it("stores empty data correctly", () => {
      persistTabs(root, [], "", {}, {}, new Set(), []);

      const stored = JSON.parse(localStorage.getItem(key)!);
      expect(stored).toEqual({ tabs: [], recent: [], active: "", drafts: {}, originals: {}, dirty: [] });
    });

    it("overwrites existing data", () => {
      localStorage.setItem(key, JSON.stringify({ tabs: ["old"], active: "old" }));

      persistTabs(root, ["new"], "new", {}, {}, new Set(), []);

      const stored = JSON.parse(localStorage.getItem(key)!);
      expect(stored.tabs).toEqual(["new"]);
      expect(stored.active).toBe("new");
    });

    it("uses the correct storage key for different roots", () => {
      const root2 = "/test/other";
      persistTabs(root2, [`${root2}/file.md`], `${root2}/file.md`, {}, {}, new Set(), []);

      expect(localStorage.getItem(storageKey(root))).toBeNull();
      expect(localStorage.getItem(storageKey(root2))).not.toBeNull();
    });
  });
});
