import { describe, expect, it } from "vitest";
import { searchWorkspace } from "./search";
import type { Entry } from "./workspace";

const entries: Entry[] = [
  { name: "meeting-notes.md", path: "work/meeting-notes.md", kind: "file", modifiedMs: 100, metadata: { tags: ["work", "urgent"] } },
  { name: "project-plan.md", path: "docs/project-plan.md", kind: "file", modifiedMs: 200, metadata: { tags: ["project"] } },
  { name: "readme.md", path: "readme.md", kind: "file", modifiedMs: 300 },
  { name: "work", path: "work", kind: "directory" },
  { name: "docs", path: "docs", kind: "directory" },
];

describe("searchWorkspace", () => {
  it("returns empty results for an empty query or no entries", () => {
    expect(searchWorkspace(entries, "")).toEqual({ notes: [], folders: [], tags: [] });
    expect(searchWorkspace([], "anything")).toEqual({ notes: [], folders: [], tags: [] });
  });

  it("ranks title matches above content matches", () => {
    const results = searchWorkspace(entries, "meeting");
    expect(results.notes.map((n) => n.entry.name)).toEqual(["meeting-notes.md"]);
    expect(results.notes[0]?.source).toBe("Title");
    expect(results.notes[0]?.score).toBe(100);
  });

  it("matches a folder path and attributes Folder source", () => {
    const results = searchWorkspace(entries, "work");
    const noteMatch = results.notes.find((n) => n.entry.name === "meeting-notes.md");
    expect(noteMatch?.source).toBe("Folder");
    expect(results.folders.map((f) => f.name)).toEqual(["work"]);
  });

  it("filters notes by folder with in:", () => {
    const results = searchWorkspace(entries, "in:docs");
    expect(results.notes.map((n) => n.entry.name)).toEqual(["project-plan.md"]);
  });

  it("filters results by type:folder and type:note", () => {
    expect(searchWorkspace(entries, "type:folder").folders.map((f) => f.name).sort()).toEqual(["docs", "work"]);
    expect(searchWorkspace(entries, "type:note").notes.map((n) => n.entry.name)).toEqual([
      "readme.md",
      "project-plan.md",
      "meeting-notes.md",
    ]);
  });

  it("omits notes and tags when results are limited to folders", () => {
    const results = searchWorkspace(entries, "type:folder");
    expect(results.notes).toHaveLength(0);
    expect(results.tags).toHaveLength(0);
  });

  it("omits folders when results are limited to notes", () => {
    const results = searchWorkspace(entries, "type:note");
    expect(results.folders).toHaveLength(0);
  });

  it("filters notes by tag:", () => {
    const results = searchWorkspace(entries, "tag:urgent");
    expect(results.notes.map((n) => n.entry.name)).toEqual(["meeting-notes.md"]);
  });

  it("collects tags from matching notes", () => {
    const results = searchWorkspace(entries, "work");
    expect(results.tags).toEqual([{ name: "work", count: 1 }]);
  });

  it("matches note content and attributes Content source", () => {
    const contents = { "work/meeting-notes.md": "quarterly planning summary" };
    const results = searchWorkspace(entries, "quarterly", contents);
    expect(results.notes.map((n) => n.entry.name)).toEqual(["meeting-notes.md"]);
    expect(results.notes[0]?.source).toBe("Content");
  });

  it("attributes Tag source and Tag score when all search words match a note's tags", () => {
    const taggedEntries: Entry[] = [
      { name: "note.md", path: "note.md", kind: "file", modifiedMs: 100, metadata: { tags: ["urgent", "work"] } },
    ];
    const results = searchWorkspace(taggedEntries, "urgent work");
    expect(results.notes.map((n) => n.entry.name)).toEqual(["note.md"]);
    expect(results.notes[0]?.source).toBe("Tag");
    expect(results.notes[0]?.score).toBe(50);
  });

  it("matches words spread across title, path, tags, and content via the shared searchable text", () => {
    const crossEntries: Entry[] = [
      { name: "Meeting Notes.md", path: "work/2024/Meeting Notes.md", kind: "file", modifiedMs: 100, metadata: { tags: ["urgent"] } },
    ];
    const contents = { "work/2024/Meeting Notes.md": "quarterly planning summary" };
    const results = searchWorkspace(crossEntries, "meeting quarterly urgent", contents);
    expect(results.notes.map((n) => n.entry.name)).toEqual(["Meeting Notes.md"]);
    expect(results.tags.map((t) => t.name)).toEqual(["urgent"]);
  });

  it("does not collect tags when a search word appears only in an unrelated field", () => {
    const entries: Entry[] = [
      { name: "plan.md", path: "project/plan.md", kind: "file", modifiedMs: 100, metadata: { tags: ["project-work"] } },
    ];
    const contents = { "project/plan.md": "planning phase" };
    const results = searchWorkspace(entries, "project alpha", contents);
    expect(results.notes).toHaveLength(0);
    expect(results.tags).toHaveLength(0);
  });

  it("matches notes in nested folder with in: filter", () => {
    const nestedEntries: Entry[] = [
      { name: "note.md", path: "work/subfolder/note.md", kind: "file", modifiedMs: 100 },
      { name: "work", path: "work", kind: "directory" },
      { name: "subfolder", path: "work/subfolder", kind: "directory" },
    ];
    const contents = { "work/subfolder/note.md": "content" };
    const results = searchWorkspace(nestedEntries, "in:work/subfolder", contents);
    expect(results.notes.map((n) => n.entry.path)).toEqual(["work/subfolder/note.md"]);
    expect(results.folders.map((f) => f.path)).toEqual(["work/subfolder"]);
  });

  it("matches nested folder contents with parent in: filter", () => {
    const nestedEntries: Entry[] = [
      { name: "note.md", path: "work/subfolder/note.md", kind: "file", modifiedMs: 100 },
      { name: "work", path: "work", kind: "directory" },
      { name: "subfolder", path: "work/subfolder", kind: "directory" },
    ];
    const contents = { "work/subfolder/note.md": "content" };
    const results = searchWorkspace(nestedEntries, "in:work", contents);
    expect(results.notes.map((n) => n.entry.path)).toEqual(["work/subfolder/note.md"]);
    expect(results.folders.map((f) => f.path).sort()).toEqual(["work", "work/subfolder"]);
  });

  it("matches folder starting with # via in: filter", () => {
    const hashEntries: Entry[] = [
      { name: "note.md", path: "#work/note.md", kind: "file", modifiedMs: 100 },
      { name: "#work", path: "#work", kind: "directory" },
    ];
    const results = searchWorkspace(hashEntries, "in:#work");
    expect(results.notes.map((n) => n.entry.path)).toEqual(["#work/note.md"]);
    expect(results.folders.map((f) => f.path)).toEqual(["#work"]);
  });
});

describe("collectTags", () => {
  it("collects tags when text query matches only in note content", () => {
    const entries: Entry[] = [
      { name: "Note.md", path: "Note.md", kind: "file", modifiedMs: 100, metadata: { tags: ["urgent"] } },
    ];
    const contents = { "Note.md": "work is important" };
    const results = searchWorkspace(entries, "#urgent work", contents);
    expect(results.notes).toHaveLength(1);
    expect(results.tags.map((t) => t.name)).toEqual(["urgent"]);
  });

  it("collects tags from notes matching a folder-only query", () => {
    const results = searchWorkspace(entries, "in:work");
    expect(results.notes.map((n) => n.entry.name)).toEqual(["meeting-notes.md"]);
    expect(results.tags.map((t) => t.name).sort()).toEqual(["urgent", "work"]);
  });
});



describe("collectTags consistency with note matching", () => {
  it("should not collect tags when note doesn't match all search words", () => {
    const entries: Entry[] = [
      { name: "plan.md", path: "project/plan.md", kind: "file", modifiedMs: 100, metadata: { tags: ["project-work"] } },
    ];
    const contents = { "project/plan.md": "planning phase" };
    
    // Search for "project alpha" - note has "project" but not "alpha"
    const results = searchWorkspace(entries, "project alpha", contents);
    
    // Note should not match (missing "alpha")
    expect(results.notes).toHaveLength(0);
    // Tags should not be collected either
    expect(results.tags).toHaveLength(0);
  });
});

describe("search result excerpts", () => {
  it("highlights the matched title text for a Title source", () => {
    const entries: Entry[] = [{ name: "Meeting.md", path: "notes/Meeting.md", kind: "file" }];
    const results = searchWorkspace(entries, "meeting");

    expect(results.notes[0]?.source).toBe("Title");
    expect(results.notes[0]?.excerpt).toBe("Meeting");
  });

  it("highlights the matched path for a Folder source", () => {
    const entries: Entry[] = [{ name: "Meeting.md", path: "notes/Meeting.md", kind: "file" }];
    const results = searchWorkspace(entries, "notes");

    expect(results.notes[0]?.source).toBe("Folder");
    expect(results.notes[0]?.excerpt).toBe("notes/Meeting.md");
  });

  it("highlights the matched content for a Content source", () => {
    const entries: Entry[] = [{ name: "note.md", path: "note.md", kind: "file" }];
    const contents = { "note.md": "quarterly planning summary" };
    const results = searchWorkspace(entries, "quarterly", contents);

    expect(results.notes[0]?.source).toBe("Content");
    expect(results.notes[0]?.excerpt).toContain("quarterly");
    expect(results.notes[0]?.excerpt).not.toMatch(/^…/);
  });

  it("highlights the matched tag for a Tag source", () => {
    const entries: Entry[] = [
      { name: "note.md", path: "note.md", kind: "file", metadata: { tags: ["urgent"] } },
    ];
    const results = searchWorkspace(entries, "urgent");

    expect(results.notes[0]?.source).toBe("Tag");
    expect(results.notes[0]?.excerpt).toBe("urgent");
  });
});
