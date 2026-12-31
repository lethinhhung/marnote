import type { WorkspaceTree } from "../../shared/domain/workspace";
import { normalizePath } from "./path";
import { getDB } from "./db";
import { QuotaExceededError, isQuotaError } from "./quota";

const DEFAULT_WORKSPACE_ID = "default";

async function withQuota<T>(operation: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isQuotaError(error)) {
      throw new QuotaExceededError(`Failed to ${operation}: storage quota exceeded`);
    }
    throw error;
  }
}

export { withQuota };

export async function getWorkspaceTree(): Promise<WorkspaceTree | null> {
  const db = await getDB();
  const record = await db.get("workspace", DEFAULT_WORKSPACE_ID);
  return record?.tree ?? null;
}

export async function saveWorkspaceTree(tree: WorkspaceTree): Promise<void> {
  const db = await getDB();
  await withQuota("save workspace", () =>
    db.put("workspace", { id: DEFAULT_WORKSPACE_ID, tree, updatedAt: Date.now() })
  );
}

export async function getFile(workspaceId: string, path: string): Promise<{ content: string; modifiedMs: number } | null> {
  const db = await getDB();
  const normalizedPath = normalizePath(path);
  const record = await db.getFromIndex("files", "by-path", normalizedPath);
  if (record && record.workspaceId === workspaceId) {
    return { content: record.content, modifiedMs: record.modifiedMs };
  }
  return null;
}

export type ReadResult = { path: string; content: string; modifiedMs: number };

export async function readFile(rootPath: string, path: string): Promise<ReadResult> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const file = await getFile(tree.path, path);
  if (!file) throw new Error(`File not found: ${path}`);
  return { path, content: file.content, modifiedMs: file.modifiedMs };
}

export type MarkdownDownloadResult = {
  content: string;
  filename: string;
};

export async function downloadNoteAsMarkdown(rootPath: string, path: string): Promise<MarkdownDownloadResult> {
  const result = await readFile(rootPath, path);
  const normalizedPath = normalizePath(path);
  const basename = normalizedPath.split("/").pop() || "note";
  const filename = basename.endsWith(".md") ? basename : `${basename}.md`;
  return { content: result.content, filename };
}
