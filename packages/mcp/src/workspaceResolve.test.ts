import { describe, expect, it } from "vitest";
import { promises as fs } from "fs";
import { join } from "path";
import { resolveWorkspace, WorkspaceError } from "./workspace.js";
import { createTempDir, cleanupTempDir } from "./test-utils.js";

describe("resolveWorkspace", () => {
  it("throws a WorkspaceError when the workspace path is empty", async () => {
    await expect(resolveWorkspace({ path: "" })).rejects.toBeInstanceOf(WorkspaceError);
    await expect(resolveWorkspace({ path: "" })).rejects.toThrow("Workspace path is required");
  });

  it("throws a WorkspaceError when the workspace path is whitespace only", async () => {
    await expect(resolveWorkspace({ path: "   " })).rejects.toThrow("Workspace path is required");
  });

  it("throws a WorkspaceError when the workspace path does not exist", async () => {
    const temp = await createTempDir();
    try {
      await expect(resolveWorkspace({ path: join(temp, "does-not-exist") })).rejects.toThrow(
        "Workspace does not exist",
      );
    } finally {
      await cleanupTempDir(temp);
    }
  });

  it("throws a WorkspaceError when the workspace path is a file rather than a directory", async () => {
    const temp = await createTempDir();
    try {
      const file = join(temp, "note.md");
      await fs.writeFile(file, "# hello");
      await expect(resolveWorkspace({ path: file })).rejects.toThrow("Workspace must be a directory");
    } finally {
      await cleanupTempDir(temp);
    }
  });

  it("resolves a valid directory to its canonical root and derived name", async () => {
    const temp = await createTempDir();
    try {
      const canonical = await fs.realpath(temp);
      const result = await resolveWorkspace({ path: temp });
      expect(result.root).toBe(canonical);
      expect(result.name).toBe(canonical.split("/").pop() ?? "workspace");
    } finally {
      await cleanupTempDir(temp);
    }
  });

  it("passes a relative path through to filesystem resolution instead of rejecting it as empty or invalid", async () => {
    const relative = "marnote-resolve-workspace-missing";
    let error: unknown;
    try {
      await resolveWorkspace({ path: relative });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(WorkspaceError);
    expect((error as Error).message).toBe("Workspace does not exist");
  });
});
