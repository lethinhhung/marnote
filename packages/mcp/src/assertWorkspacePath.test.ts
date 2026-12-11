import { describe, expect, it } from "vitest";
import { join } from "path";
import { promises as fs } from "fs";
import { assertWorkspacePath, WorkspaceError } from "./workspace.js";
import { createTempDir, cleanupTempDir } from "./test-utils.js";

describe("assertWorkspacePath", () => {
  it("accepts a regular file within the workspace", async () => {
    const root = await createTempDir();
    try {
      const target = join(root, "note.md");
      await fs.writeFile(target, "content");
      await expect(assertWorkspacePath(root, target)).resolves.toBeUndefined();
    } finally {
      await cleanupTempDir(root);
    }
  });

  it("accepts a nested path within the workspace", async () => {
    const root = await createTempDir();
    try {
      await fs.mkdir(join(root, "folder"), { recursive: true });
      const target = join(root, "folder", "note.md");
      await fs.writeFile(target, "content");
      await expect(assertWorkspacePath(root, target)).resolves.toBeUndefined();
    } finally {
      await cleanupTempDir(root);
    }
  });

  it("rejects a path that escapes the workspace", async () => {
    const root = await createTempDir();
    const escapeTarget = join(root, "..", "escape.md");
    await fs.writeFile(escapeTarget, "content");
    try {
      await expect(assertWorkspacePath(root, escapeTarget)).rejects.toThrow(WorkspaceError);
    } finally {
      await fs.rm(escapeTarget, { force: true });
      await cleanupTempDir(root);
    }
  });

  it("rejects a path whose target is a symlink", async () => {
    const root = await createTempDir();
    try {
      const link = join(root, "link");
      await fs.symlink(root, link);
      await expect(assertWorkspacePath(root, link)).rejects.toThrow(WorkspaceError);
    } finally {
      await cleanupTempDir(root);
    }
  });

  it("rejects a path whose intermediate segment is a symlink", async () => {
    const root = await createTempDir();
    try {
      await fs.mkdir(join(root, "real"), { recursive: true });
      await fs.writeFile(join(root, "real", "note.md"), "content");
      const link = join(root, "link");
      await fs.symlink(join(root, "real"), link);
      await expect(assertWorkspacePath(root, join(link, "note.md"))).rejects.toThrow(
        WorkspaceError
      );
    } finally {
      await cleanupTempDir(root);
    }
  });
});
