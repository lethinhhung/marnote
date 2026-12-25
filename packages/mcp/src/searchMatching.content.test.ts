import { describe, it, expect } from "vitest";
import { searchWorkspace } from "./searchMatching.js";
import { WorkspaceEntry } from "./workspace.js";

function dir(name: string, path: string, children: WorkspaceEntry[] = []): WorkspaceEntry {
  return { name, path, kind: "directory", children };
}

function file(name: string, path: string): WorkspaceEntry {
  return { name, path, kind: "file" };
}

const taggedTree: WorkspaceEntry[] = [
  dir("Notes", "Notes", [
    file("Work.md", "Notes/Work.md"),
    file("Personal.md", "Notes/Personal.md"),
    file("Readme.md", "Notes/Readme.md"),
  ]),
];

const contentMap = new Map<string, string>([
  ["Notes/Work.md", "# Work Notes\n\nThis is about the project meeting and deadlines."],
  ["Notes/Personal.md", "# Personal\n\nShopping list and personal tasks."],
  ["Notes/Readme.md", "# Readme\n\nWelcome to the workspace."],
]);

describe("searchWorkspace - content matching", () => {
  it("matches content when provided in options", () => {
    const results = searchWorkspace(taggedTree, "deadlines", { contents: contentMap });
    expect(results).toHaveLength(1);
    expect(results[0].path).toBe("Notes/Work.md");
    expect(results[0].source).toBe("Content");
    expect(results[0].score).toBe(20);
  });

  it("includes excerpt for content matches", () => {
    const results = searchWorkspace(taggedTree, "deadlines", { contents: contentMap });
    expect(results[0].excerpt).toContain("deadlines");
    expect(results[0].excerpt.length).toBeGreaterThan(0);
  });

  it("excerpt contains matched text with context", () => {
    const results = searchWorkspace(taggedTree, "project meeting", { contents: contentMap });
    const match = results.find((r) => r.path === "Notes/Work.md");
    expect(match?.excerpt).toContain("project");
    expect(match?.excerpt).toContain("meeting");
  });

  it("excerpt is truncated with ellipsis when needed", () => {
    const longContent = "A".repeat(200) + " target " + "B".repeat(200);
    const tree = [file("Long.md", "Long.md")];
    const contents = new Map([["Long.md", longContent]]);
    const results = searchWorkspace(tree, "target", { contents });
    expect(results[0].excerpt).toContain("target");
    expect(results[0].excerpt.startsWith("…")).toBe(true);
    expect(results[0].excerpt.endsWith("…")).toBe(true);
  });

  it("ranks content matches lowest", () => {
    const tree = [
      dir("Notes", "Notes", [
        file("target.md", "Notes/target.md"),
        file("Other.md", "Notes/Other.md"),
      ]),
    ];
    const tags = new Map<string, string[]>([["Notes/Other.md", ["target"]]]);
    const contents = new Map([["Notes/Other.md", "This contains target in content"]]);
    const results = searchWorkspace(tree, "target", { tags, contents });
    const titleMatch = results.find((r) => r.path === "Notes/target.md");
    const tagMatch = results.find((r) => r.path === "Notes/Other.md" && r.source === "Tag");
    expect(titleMatch?.score).toBe(100);
    expect(tagMatch?.score).toBe(50);
    const contentOnlyResults = searchWorkspace(tree, "contains", { contents });
    expect(contentOnlyResults[0]?.source).toBe("Content");
    expect(contentOnlyResults[0]?.score).toBe(20);
  });
});
