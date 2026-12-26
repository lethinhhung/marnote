import { describe, it, expect } from "vitest";
import { searchWorkspace } from "./searchMatching.js";
import { WorkspaceEntry } from "./workspace.js";

function dir(name: string, path: string, children: WorkspaceEntry[] = []): WorkspaceEntry {
  return { name, path, kind: "directory", children };
}

function file(name: string, path: string): WorkspaceEntry {
  return { name, path, kind: "file" };
}

describe("searchWorkspace - excerpt for non-content matches", () => {
  const tree = [
    dir("Notes", "Notes", [
      file("Meeting.md", "Notes/Meeting.md"),
      file("Personal.md", "Notes/Personal.md"),
    ]),
  ];
  const contents = new Map([
    ["Notes/Meeting.md", "Lunch plans and reminders."],
    ["Notes/Personal.md", "Shopping list and personal tasks."],
  ]);

  it("uses the start of the content as the excerpt for a title match", () => {
    const results = searchWorkspace(tree, "meeting", { contents });
    const match = results.find((r) => r.path === "Notes/Meeting.md");
    expect(match?.source).toBe("Title");
    expect(match?.excerpt).toBe("Lunch plans and reminders.");
  });

  it("uses the start of the content as the excerpt for a path match", () => {
    const results = searchWorkspace(tree, "notes", { contents });
    const match = results.find((r) => r.path === "Notes/Meeting.md");
    expect(match?.source).toBe("Path");
    expect(match?.excerpt).toBe("Lunch plans and reminders.");
  });

  it("uses the start of the content as the excerpt for a tag match", () => {
    const tags = new Map([["Notes/Personal.md", ["important"]]]);
    const results = searchWorkspace(tree, "important", { tags, contents });
    const match = results.find((r) => r.path === "Notes/Personal.md");
    expect(match?.source).toBe("Tag");
    expect(match?.excerpt).toBe("Shopping list and personal tasks.");
  });

  it("returns an empty excerpt when the matched note has no content", () => {
    const emptyTree = [file("Blank.md", "Blank.md")];
    const results = searchWorkspace(emptyTree, "blank");
    expect(results[0]?.excerpt).toBe("");
  });
});
