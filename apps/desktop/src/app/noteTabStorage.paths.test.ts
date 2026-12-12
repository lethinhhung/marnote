import { notePaths } from "./noteTabStorage";
import type { Entry } from "../shared/domain/workspace";
import { describe, it, expect } from "vitest";

describe("notePaths", () => {
  const entries: Entry[] = [
    {
      name: "root",
      path: "/test/workspace",
      kind: "directory",
      children: [
        { name: "file1.md", path: "/test/workspace/file1.md", kind: "file" },
        { name: "file2.txt", path: "/test/workspace/file2.txt", kind: "file" },
        {
          name: "folder",
          path: "/test/workspace/folder",
          kind: "directory",
          children: [
            { name: "nested.md", path: "/test/workspace/folder/nested.md", kind: "file" },
            { name: "deep.txt", path: "/test/workspace/folder/deep.txt", kind: "file" },
            {
              name: "subfolder",
              path: "/test/workspace/folder/subfolder",
              kind: "directory",
              children: [
                { name: "deep.md", path: "/test/workspace/folder/subfolder/deep.md", kind: "file" },
              ],
            },
          ],
        },
      ],
    },
  ];

  it("flattens all file paths from tree", () => {
    const result = notePaths(entries);
    expect(result).toEqual([
      "/test/workspace/file1.md",
      "/test/workspace/file2.txt",
      "/test/workspace/folder/nested.md",
      "/test/workspace/folder/deep.txt",
      "/test/workspace/folder/subfolder/deep.md",
    ]);
  });

  it("returns empty array for empty entries", () => {
    const result = notePaths([]);
    expect(result).toEqual([]);
  });

  it("returns empty array when entries is undefined", () => {
    const result = notePaths(undefined);
    expect(result).toEqual([]);
  });

  it("handles directory with no children", () => {
    const entries: Entry[] = [
      { name: "empty", path: "/test/workspace/empty", kind: "directory", children: [] },
    ];
    const result = notePaths(entries);
    expect(result).toEqual([]);
  });

  it("handles only directories", () => {
    const entries: Entry[] = [
      {
        name: "folder1",
        path: "/test/workspace/folder1",
        kind: "directory",
        children: [
          { name: "folder2", path: "/test/workspace/folder1/folder2", kind: "directory", children: [] },
        ],
      },
    ];
    const result = notePaths(entries);
    expect(result).toEqual([]);
  });
});
