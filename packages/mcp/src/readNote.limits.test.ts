import { promises as fs } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { readNote } from "./readNote.js";
import { createTempDir, cleanupTempDir } from "./readNote.test-utils.js";

describe("readNote output limit", () => {
  it("truncates content above 64 KiB and marks the response", async () => {
    const root = await createTempDir();
    try {
      await fs.writeFile(join(root, "large.md"), "x".repeat(70 * 1024));
      const result = await readNote(root, "large.md");
      expect(Buffer.byteLength(result.content)).toBeLessThanOrEqual(64 * 1024);
      expect(result.content).toContain("[Note truncated at 64 KiB]");
    } finally {
      await cleanupTempDir(root);
    }
  });

  it("does not exceed 64 KiB when truncation splits a multibyte UTF-8 sequence", async () => {
    const root = await createTempDir();
    try {
      const markerBytes = Buffer.byteLength("\n\n[Note truncated at 64 KiB]");
      const maxContentBytes = 64 * 1024 - markerBytes;
      // The emoji's first byte lands exactly at the maxContentBytes cut, splitting the sequence.
      await fs.writeFile(join(root, "multibyte.md"), "a".repeat(maxContentBytes - 1) + "😀");
      const result = await readNote(root, "multibyte.md");
      expect(Buffer.byteLength(result.content)).toBeLessThanOrEqual(64 * 1024);
      expect(result.content).toContain("[Note truncated at 64 KiB]");
    } finally {
      await cleanupTempDir(root);
    }
  });
});
