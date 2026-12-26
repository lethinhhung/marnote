import { describe, it, expect } from "vitest";
import { searchWorkspace } from "./searchMatching.js";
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
