import { describe, expect, it } from "vitest";
import { uniqueCreatePath, type Entry } from "./workspace";

const file = (path: string): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "file",
});
const folder = (path: string): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "directory",
});

describe("uniqueCreatePath", () => {
  it("keeps an unchanged path when there is no sibling conflict", () => {
    expect(uniqueCreatePath([file("notes/existing.md")], "notes/new.md")).toBe("notes/new.md");
  });

  it("matches sibling conflicts without regard to case", () => {
    expect(uniqueCreatePath([file("notes/REPORT.md")], "notes/report.md")).toBe("notes/report-1.md");
  });

  it("uses the first available numeric suffix", () => {
    const entries = [file("notes/plan.md"), file("notes/plan-1.md"), file("notes/plan-2.md")];
    expect(uniqueCreatePath(entries, "notes/plan.md")).toBe("notes/plan-3.md");
  });

  it("preserves the .md extension when adding a suffix", () => {
    expect(uniqueCreatePath([file("notes/draft.md")], "notes/draft.md")).toBe("notes/draft-1.md");
  });

  it("handles root-level paths", () => {
    expect(uniqueCreatePath([file("README.md")], "README.md")).toBe("README-1.md");
  });

  it("checks conflicts among entries in the same nested folder", () => {
    const entries = [file("projects/alpha/brief.md"), file("projects/beta/brief.md")];
    expect(uniqueCreatePath(entries, "projects/alpha/brief.md")).toBe("projects/alpha/brief-1.md");
  });

  it("detects conflicts in nested folders when given a tree with children", () => {
    const entries: Entry[] = [
      {
        name: "projects",
        path: "projects",
        kind: "directory",
        children: [
          {
            name: "alpha",
            path: "projects/alpha",
            kind: "directory",
            children: [
              { name: "brief.md", path: "projects/alpha/brief.md", kind: "file" },
            ],
          },
        ],
      },
    ];
    expect(uniqueCreatePath(entries, "projects/alpha/brief.md")).toBe("projects/alpha/brief-1.md");
    expect(uniqueCreatePath(entries, "projects/alpha/new.md")).toBe("projects/alpha/new.md");
  });

  it("handles uppercase .MD extension when adding a suffix", () => {
    expect(uniqueCreatePath([file("notes/REPORT.MD")], "notes/REPORT.MD")).toBe("notes/REPORT-1.MD");
    expect(uniqueCreatePath([file("notes/draft.Md")], "notes/draft.Md")).toBe("notes/draft-1.Md");
  });

  it("handles uppercase .MD extension conflict with lowercase existing file", () => {
    expect(uniqueCreatePath([file("notes/report.md")], "notes/REPORT.MD")).toBe("notes/REPORT-1.MD");
  });

  it("detects conflict between file and folder with same stem", () => {
    expect(uniqueCreatePath([folder("notes")], "notes.md")).toBe("notes-1.md");
  });

  it("detects conflict between folder and file with same stem", () => {
    expect(uniqueCreatePath([file("notes.md")], "notes")).toBe("notes-1");
  });

  it("detects case-insensitive conflict between file and folder", () => {
    expect(uniqueCreatePath([folder("notes")], "Notes.md")).toBe("Notes-1.md");
    expect(uniqueCreatePath([file("Notes.md")], "notes")).toBe("notes-1");
  });

  it("preserves the parent folder casing when adding a suffix", () => {
    expect(
      uniqueCreatePath([file("Notes/existing.md"), file("Notes/new.md")], "Notes/new.md"),
    ).toBe("Notes/new-1.md");
    expect(
      uniqueCreatePath([file("Projects/Alpha/brief.md")], "Projects/Alpha/brief.md"),
    ).toBe("Projects/Alpha/brief-1.md");
  });
});

describe("uniqueCreatePath folder paths", () => {
  it("keeps a folder path unchanged when there is no sibling conflict", () => {
    expect(uniqueCreatePath([folder("projects/notes")], "projects/archive")).toBe("projects/archive");
  });

  it("matches folder conflicts without regard to case", () => {
    expect(uniqueCreatePath([folder("projects/NOTES")], "projects/notes")).toBe("projects/notes-1");
  });

  it("uses the first available numeric suffix for folders", () => {
    const entries = [folder("projects/plan"), folder("projects/plan-1"), folder("projects/plan-2")];
    expect(uniqueCreatePath(entries, "projects/plan")).toBe("projects/plan-3");
  });

  it("handles root-level folders", () => {
    expect(uniqueCreatePath([folder("Inbox")], "Inbox")).toBe("Inbox-1");
  });
});
