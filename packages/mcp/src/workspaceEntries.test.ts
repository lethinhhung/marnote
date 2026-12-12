import { describe, expect, it } from "vitest";
import { isHiddenWorkspaceEntry } from "./workspaceEntries.js";

describe("isHiddenWorkspaceEntry", () => {
  it("returns true for dotfiles and dot directories", () => {
    expect(isHiddenWorkspaceEntry(".hidden.md")).toBe(true);
    expect(isHiddenWorkspaceEntry(".marnote-trash")).toBe(true);
    expect(isHiddenWorkspaceEntry(".marnote")).toBe(true);
    expect(isHiddenWorkspaceEntry(".git")).toBe(true);
  });

  it("returns false for regular files and directories", () => {
    expect(isHiddenWorkspaceEntry("note.md")).toBe(false);
    expect(isHiddenWorkspaceEntry("folder")).toBe(false);
    expect(isHiddenWorkspaceEntry("Notes/Meeting.md")).toBe(false);
  });

  it("returns false for an empty name", () => {
    expect(isHiddenWorkspaceEntry("")).toBe(false);
  });
});
