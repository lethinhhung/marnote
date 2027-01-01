import { describe, expect, it } from "vitest";
import {
  addEntryToTree,
  findEntry,
  moveEntryInTree,
  removeEntryFromTree,
  updateEntryInTree,
  updateEntryMetadataInTree,
} from "./treeMutations";
import type { Entry } from "./treeMutations";

const file = (path: string, modifiedMs = 100): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "file",
  modifiedMs,
});

const folder = (path: string, children: Entry[] = []): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "directory",
  children,
});

describe("findEntry", () => {
  it("finds a top-level entry by path", () => {
    const entries = [file("a.md")];
    expect(findEntry(entries, "a.md")?.path).toBe("a.md");
  });

  it("finds a nested entry by path", () => {
    const entries = [folder("docs", [file("docs/note.md")])];
    expect(findEntry(entries, "docs/note.md")?.path).toBe("docs/note.md");
  });

  it("returns undefined for a missing path", () => {
    expect(findEntry([file("a.md")], "missing.md")).toBeUndefined();
  });
});

describe("updateEntryInTree", () => {
  it("updates isEmpty and modifiedMs on a top-level entry", () => {
    const entries = [file("a.md", 1)];
    const result = updateEntryInTree(entries, "a.md", true, 999);
    expect(result[0]?.isEmpty).toBe(true);
    expect(result[0]?.modifiedMs).toBe(999);
  });

  it("updates a nested entry", () => {
    const entries = [folder("docs", [file("docs/note.md", 1)])];
    const result = updateEntryInTree(entries, "docs/note.md", false, 5);
    expect(findEntry(result, "docs/note.md")?.modifiedMs).toBe(5);
  });

  it("leaves other entries unchanged and does not mutate the input", () => {
    const entries = [file("a.md", 1), file("b.md", 2)];
    const result = updateEntryInTree(entries, "a.md", true, 999);
    expect(result[1]?.modifiedMs).toBe(2);
    expect(entries[0]?.modifiedMs).toBe(1);
    expect(entries[0]?.isEmpty).toBeUndefined();
  });
});

describe("addEntryToTree", () => {
  it("adds a file at the workspace root", () => {
    const result = addEntryToTree([file("a.md")], "b.md", "file", false, 2);
    expect(result.map((e) => e.path)).toEqual(["a.md", "b.md"]);
    expect(findEntry(result, "b.md")?.kind).toBe("file");
  });

  it("adds a directory at the workspace root with an empty children array", () => {
    const result = addEntryToTree([file("a.md")], "docs", "directory", true, 2);
    const docs = findEntry(result, "docs");
    expect(docs?.kind).toBe("directory");
    expect(docs?.children).toEqual([]);
  });

  it("ignores a duplicate path at the root", () => {
    const entries = [file("a.md", 1)];
    const result = addEntryToTree(entries, "a.md", "file", false, 2);
    expect(result).toHaveLength(1);
    expect(result[0]?.modifiedMs).toBe(1);
  });

  it("does not mutate the input", () => {
    const entries = [file("a.md")];
    addEntryToTree(entries, "b.md", "file", false, 2);
    expect(entries).toHaveLength(1);
  });

  it("adds a note and folder inside a nested directory", () => {
    const entries = [folder("docs", [folder("docs/guides")])];
    const withNote = addEntryToTree(entries, "docs/guides/start.md", "file", true, 2);
    const result = addEntryToTree(withNote, "docs/guides/examples", "directory", true, 3);
    expect(findEntry(result, "docs/guides/start.md")?.kind).toBe("file");
    expect(findEntry(result, "docs/guides/examples")?.kind).toBe("directory");
  });
});

describe("moveEntryInTree", () => {
  it("moves a root file to another root path", () => {
    const result = moveEntryInTree([file("a.md")], "a.md", "z.md");
    expect(result.map((e) => e.path)).toEqual(["z.md"]);
    expect(findEntry(result, "a.md")).toBeUndefined();
  });

  it("moves a nested file into a folder", () => {
    const entries = [file("a.md"), folder("docs")];
    const result = moveEntryInTree(entries, "a.md", "docs/a.md");
    expect(findEntry(result, "docs/a.md")?.path).toBe("docs/a.md");
    expect(findEntry(result, "a.md")).toBeUndefined();
  });

  it("renames a folder and rebases all descendant paths", () => {
    const entries = [folder("docs", [folder("docs/guides", [file("docs/guides/start.md")])])];
    const result = moveEntryInTree(entries, "docs", "articles");
    expect(findEntry(result, "articles/guides/start.md")?.path).toBe("articles/guides/start.md");
    expect(findEntry(result, "docs")).toBeUndefined();
  });

  it("renames a nested folder without losing it from the tree", () => {
    const entries = [folder("docs", [folder("docs/guides", [folder("docs/guides/old", [file("docs/guides/old/start.md")])])])];
    const result = moveEntryInTree(entries, "docs/guides/old", "docs/guides/new");
    expect(findEntry(result, "docs/guides/new")?.kind).toBe("directory");
    expect(findEntry(result, "docs/guides/new/start.md")?.path).toBe("docs/guides/new/start.md");
    expect(findEntry(result, "docs/guides/old")).toBeUndefined();
  });

  it("returns entries unchanged when the source is missing", () => {
    const entries = [file("a.md")];
    const result = moveEntryInTree(entries, "missing.md", "b.md");
    expect(result).toEqual(entries);
  });
});

describe("removeEntryFromTree", () => {
  it("removes a top-level entry", () => {
    const result = removeEntryFromTree([file("a.md"), file("b.md")], "a.md");
    expect(result.map((e) => e.path)).toEqual(["b.md"]);
  });

  it("removes a nested entry", () => {
    const entries = [folder("docs", [file("docs/note.md")])];
    const result = removeEntryFromTree(entries, "docs/note.md");
    expect(findEntry(result, "docs/note.md")).toBeUndefined();
    expect(findEntry(result, "docs")?.children).toEqual([]);
  });

  it("does not mutate the input", () => {
    const entries = [file("a.md"), file("b.md")];
    removeEntryFromTree(entries, "a.md");
    expect(entries).toHaveLength(2);
  });
});

describe("updateEntryMetadataInTree", () => {
  it("merges metadata on a top-level entry", () => {
    const entries = [file("a.md")];
    const result = updateEntryMetadataInTree(entries, "a.md", { tags: ["work"] });
    expect(findEntry(result, "a.md")?.metadata?.tags).toEqual(["work"]);
  });

  it("updates metadata on a nested entry", () => {
    const entries = [folder("docs", [file("docs/note.md")])];
    const result = updateEntryMetadataInTree(entries, "docs/note.md", { favorite: true });
    expect(findEntry(result, "docs/note.md")?.metadata?.favorite).toBe(true);
  });

  it("does not mutate the input", () => {
    const entries = [file("a.md")];
    updateEntryMetadataInTree(entries, "a.md", { tags: ["work"] });
    expect(entries[0]?.metadata).toBeUndefined();
  });
});

describe("moveEntryInTree edge cases", () => {
  it("throws when destination parent doesn't exist", () => {
    const entries = [file("a.md"), folder("docs")];
    expect(() => moveEntryInTree(entries, "a.md", "nonexistent/a.md")).toThrow("Parent directory does not exist");
  });
});

describe("addEntryToTree edge cases", () => {
  it("throws when parent doesn't exist", () => {
    const entries = [folder("docs")];
    expect(() => addEntryToTree(entries, "nonexistent/note.md", "file", false, 1)).toThrow("Parent directory does not exist");
  });
});
