import { describe, it, expect } from "vitest";
import { searchWorkspace, searchWorkspacePage } from "./searchMatching.js";
import { WorkspaceEntry } from "./workspace.js";

function dir(name: string, path: string, children: WorkspaceEntry[] = []): WorkspaceEntry {
  return { name, path, kind: "directory", children };
}

function file(name: string, path: string): WorkspaceEntry {
  return { name, path, kind: "file" };
}

const sampleTree: WorkspaceEntry[] = [
  dir("Notes", "Notes", [
    file("Readme.md", "Notes/Readme.md"),
    file("TODO.md", "Notes/TODO.md"),
    dir("Projects", "Notes/Projects", [
      file("Alpha.md", "Notes/Projects/Alpha.md"),
      file("Beta.md", "Notes/Projects/Beta.md"),
      dir("Deep", "Notes/Projects/Deep", [
        file("Nested.md", "Notes/Projects/Deep/Nested.md"),
      ]),
    ]),
  ]),
  file("Config.json", "Config.json"),
];

describe("searchWorkspace - basic behavior", () => {
  it("returns empty array for empty query", () => {
    expect(searchWorkspace(sampleTree, "")).toEqual([]);
    expect(searchWorkspace(sampleTree, "   ")).toEqual([]);
  });

  it("limits results to default of 20", () => {
    const manyFiles: WorkspaceEntry[] = [
      dir("Notes", "Notes", Array.from({ length: 25 }, (_, i) => file(`Note${i}.md`, `Notes/Note${i}.md`))),
    ];
    const results = searchWorkspace(manyFiles, "Note");
    expect(results).toHaveLength(20);
  });

  it("respects custom limit up to maximum of 100", () => {
    const manyFiles: WorkspaceEntry[] = [
      dir("Notes", "Notes", Array.from({ length: 150 }, (_, i) => file(`Note${i}.md`, `Notes/Note${i}.md`))),
    ];
    const results = searchWorkspace(manyFiles, "Note", { limit: 50 });
    expect(results).toHaveLength(50);

    const resultsMax = searchWorkspace(manyFiles, "Note", { limit: 200 });
    expect(resultsMax).toHaveLength(100);
  });
});

describe("searchWorkspacePage - pagination metadata", () => {
  it("returns total count of all matches before limit is applied", () => {
    const manyFiles: WorkspaceEntry[] = [
      dir("Notes", "Notes", Array.from({ length: 25 }, (_, i) => file(`Note${i}.md`, `Notes/Note${i}.md`))),
    ];
    const page = searchWorkspacePage(manyFiles, "Note");
    expect(page.matches).toHaveLength(20);
    expect(page.total).toBe(25);
  });

  it("returns total equal to matches length when under default limit", () => {
    const fewFiles: WorkspaceEntry[] = [
      dir("Notes", "Notes", [
        file("Note1.md", "Notes/Note1.md"),
        file("Note2.md", "Notes/Note2.md"),
      ]),
    ];
    const page = searchWorkspacePage(fewFiles, "Note");
    expect(page.matches).toHaveLength(2);
    expect(page.total).toBe(2);
  });

  it("returns total reflecting all matches when custom limit is lower than total", () => {
    const manyFiles: WorkspaceEntry[] = [
      dir("Notes", "Notes", Array.from({ length: 30 }, (_, i) => file(`Note${i}.md`, `Notes/Note${i}.md`))),
    ];
    const page = searchWorkspacePage(manyFiles, "Note", { limit: 10 });
    expect(page.matches).toHaveLength(10);
    expect(page.total).toBe(30);
  });

  it("returns zero total and empty matches for empty query", () => {
    const page = searchWorkspacePage(sampleTree, "");
    expect(page.matches).toEqual([]);
    expect(page.total).toBe(0);
  });

  it("returns zero total and empty matches for no matches", () => {
    const page = searchWorkspacePage(sampleTree, "nonexistent");
    expect(page.matches).toEqual([]);
    expect(page.total).toBe(0);
  });
});
