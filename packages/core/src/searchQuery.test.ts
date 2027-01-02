import { describe, expect, it } from "vitest";
import { folderMatches, hasWords, parseSearchQuery } from "./searchQuery.js";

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

  it("tolerates a trailing slash in the folder filter", () => {
    expect(folderMatches("work/note.md", "work/")).toBe(true);
    expect(folderMatches("work/sub/note.md", "work/sub/")).toBe(true);
    expect(folderMatches("work/note.md", "work///")).toBe(true);
    expect(folderMatches("other/note.md", "work/")).toBe(false);
  });

  it("treats a folder filter of only slashes as matching everything", () => {
    expect(folderMatches("any/path.md", "/")).toBe(true);
    expect(folderMatches("any/path.md", "///")).toBe(true);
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

describe("parseSearchQuery", () => {
  it("returns an empty filter for an empty or whitespace-only query", () => {
    expect(parseSearchQuery("")).toEqual({ text: "", tag: "", folder: "", type: "" });
    expect(parseSearchQuery("   ")).toEqual({ text: "", tag: "", folder: "", type: "" });
  });

  it("parses tag, in, and type filters case-insensitively", () => {
    expect(parseSearchQuery("tag:meetings")).toEqual({ text: "", tag: "meetings", folder: "", type: "" });
    expect(parseSearchQuery("TAG:Meetings")).toEqual({ text: "", tag: "meetings", folder: "", type: "" });
    expect(parseSearchQuery("in:docs")).toEqual({ text: "", tag: "", folder: "docs", type: "" });
    expect(parseSearchQuery("IN:Docs")).toEqual({ text: "", tag: "", folder: "docs", type: "" });
    expect(parseSearchQuery("type:note")).toEqual({ text: "", tag: "", folder: "", type: "note" });
    expect(parseSearchQuery("type:folder")).toEqual({ text: "", tag: "", folder: "", type: "folder" });
    expect(parseSearchQuery("TYPE:Folder")).toEqual({ text: "", tag: "", folder: "", type: "folder" });
  });

  it("parses #tag shorthand and combines plain words into text", () => {
    expect(parseSearchQuery("#meetings")).toEqual({ text: "", tag: "meetings", folder: "", type: "" });
    expect(parseSearchQuery("project alpha")).toEqual({ text: "project alpha", tag: "", folder: "", type: "" });
    expect(parseSearchQuery("project alpha tag:beta in:src type:note")).toEqual({
      text: "project alpha",
      tag: "beta",
      folder: "src",
      type: "note",
    });
  });

  it("treats a lone # as producing no filter", () => {
    expect(parseSearchQuery("#")).toEqual({ text: "", tag: "", folder: "", type: "" });
  });

  it("parses in: filter with leading # as literal folder name", () => {
    expect(parseSearchQuery("in:#work")).toEqual({ text: "", tag: "", folder: "#work", type: "" });
  });

  it("parses tag: filter with leading # as tag name without #", () => {
    expect(parseSearchQuery("tag:#work")).toEqual({ text: "", tag: "work", folder: "", type: "" });
  });
});
