import { describe, expect, it } from "vitest";
import { folderMatches, hasWords } from "./searchQuery.js";

describe("folderMatches", () => {
  it("matches every path when the folder filter is empty", () => {
    expect(folderMatches("any/path.md", "")).toBe(true);
    expect(folderMatches("", "")).toBe(true);
  });

  it("matches an exact folder path", () => {
    expect(folderMatches("work", "work")).toBe(true);
    expect(folderMatches("work/note.md", "work/note.md")).toBe(true);
  });

  it("matches any path beneath a nested folder", () => {
    expect(folderMatches("work/sub/note.md", "work/sub")).toBe(true);
    expect(folderMatches("work/note.md", "work")).toBe(true);
  });

  it("does not match a path outside a nested folder", () => {
    expect(folderMatches("work/note.md", "work/sub")).toBe(false);
    expect(folderMatches("other/note.md", "work")).toBe(false);
  });

  it("matches a single path segment anywhere in the path", () => {
    expect(folderMatches("a/work/note.md", "work")).toBe(true);
    expect(folderMatches("work/a/note.md", "work")).toBe(true);
    expect(folderMatches("a/note.md", "work")).toBe(false);
  });

  it("matches case-insensitively", () => {
    expect(folderMatches("Work/Note.md", "work")).toBe(true);
    expect(folderMatches("WORK/SUB/note.md", "Work/Sub")).toBe(true);
  });

  it("matches a hash-prefixed folder as a path segment", () => {
    expect(folderMatches("#work/note.md", "#work")).toBe(true);
    expect(folderMatches("note.md", "#work")).toBe(false);
  });
});

describe("hasWords", () => {
  it("returns true when every query word appears in the value", () => {
    expect(hasWords("hello world", ["hello", "world"])).toBe(true);
    expect(hasWords("world hello", ["hello", "world"])).toBe(true);
  });

  it("returns false when any query word is missing", () => {
    expect(hasWords("hello world", ["hello", "missing"])).toBe(false);
  });

  it("returns true for an empty query word list", () => {
    expect(hasWords("anything", [])).toBe(true);
  });

  it("is case-sensitive", () => {
    expect(hasWords("Hello WORLD", ["hello"])).toBe(false);
    expect(hasWords("Hello WORLD", ["Hello"])).toBe(true);
  });

  it("matches words as substrings", () => {
    expect(hasWords("notes/meeting-notes.md", ["meeting", "notes"])).toBe(true);
  });
});
