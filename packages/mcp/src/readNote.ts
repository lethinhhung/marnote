import { promises as fs } from "fs";
import { validateWorkspaceRelativePath, assertWorkspacePath, isMarkdownFile, WorkspaceError } from "./workspace.js";

const MAX_NOTE_BYTES = 64 * 1024;

export interface ReadNoteResult {
  path: string;
  content: string;
}

export async function readNote(root: string, relativePath: string): Promise<ReadNoteResult> {
  const canonicalPath = validateWorkspaceRelativePath(root, relativePath);

  if (!isMarkdownFile(canonicalPath)) {
    throw new WorkspaceError("Expected a Markdown file");
  }

  try {
    await assertWorkspacePath(root, canonicalPath);
  } catch (error) {
    if (error instanceof WorkspaceError) throw error;
    throw new WorkspaceError("Note not found");
  }

  let stats: Awaited<ReturnType<typeof fs.stat>>;
  try {
    stats = await fs.stat(canonicalPath);
  } catch {
    throw new WorkspaceError("Note not found");
  }

  if (!stats.isFile()) {
    throw new WorkspaceError("Expected a Markdown file");
  }

  const handle = await fs.open(canonicalPath, "r");
  try {
    const marker = "\n\n[Note truncated at 64 KiB]";
    const markerBytes = Buffer.byteLength(marker);
    const maxContentBytes = MAX_NOTE_BYTES - markerBytes;
    const buffer = Buffer.alloc(maxContentBytes + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const truncated = bytesRead > maxContentBytes;
    const content = buffer.subarray(0, Math.min(bytesRead, maxContentBytes)).toString("utf-8");
    return {
      path: relativePath,
      content: truncated ? `${content}${marker}` : content,
    };
  } finally {
    await handle.close();
  }
}
