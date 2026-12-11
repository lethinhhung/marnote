import type { WorkspaceTree } from "../shared/domain/workspace";
import { getDB } from "./workspace/db";
import { QuotaExceededError, isQuotaError } from "./workspace/quota";
import { addEntryToTree, updateEntryMetadataInTree } from "./workspace/treeMutations";
import type { UpdateEntryMetadataInput } from "./workspace/files";
import { getWorkspaceTree, saveWorkspaceTree } from "./workspace/files";

export { QuotaExceededError } from "./workspace/quota";
export { exportWorkspace, importWorkspace, validateZipEntryPaths } from "./workspace/workspacePortability";

export type { ReadResult, MarkdownDownloadResult } from "./workspace/files";
export type { UpdateEntryMetadataInput } from "./workspace/files";
export type { TrashItem } from "./workspace/trash";

export {
  putFile,
  listFiles,
  readFile,
  downloadNoteAsMarkdown,
  writeFile,
  createFile,
  moveFile,
  deleteFile,
  getWorkspaceTree,
  saveWorkspaceTree,
} from "./workspace/files";

export { listTrash, restoreTrash, emptyTrash } from "./workspace/trash";

function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
}

export async function openWorkspace(): Promise<WorkspaceTree> {
  const tree = await getWorkspaceTree();
  if (!tree) {
    throw new Error("Workspace not initialized");
  }
  return tree;
}

export async function openDefaultWorkspace(): Promise<WorkspaceTree> {
  let tree = await getWorkspaceTree();
  if (!tree) {
    tree = {
      name: "Notes",
      path: "/",
      entries: [],
      tags: {},
      manualOrder: {},
    };
    await saveWorkspaceTree(tree);
  }
  return tree;
}

export async function listWorkspace(): Promise<WorkspaceTree> {
  return openDefaultWorkspace();
}

export async function createFolder(rootPath: string, path: string): Promise<string> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedPath = normalizePath(path);
  tree.entries = addEntryToTree(tree.entries, normalizedPath, "directory", true, Date.now());
  await saveWorkspaceTree(tree);
  return normalizedPath;
}

export async function updateEntryMetadata(rootPath: string, path: string, metadata: UpdateEntryMetadataInput): Promise<void> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedPath = normalizePath(path);
  tree.entries = updateEntryMetadataInTree(tree.entries, normalizedPath, metadata);
  await saveWorkspaceTree(tree);
}

export async function saveWorkspaceTags(rootPath: string, tags: Record<string, string>): Promise<void> {
  const db = await getDB();
  const id = `${rootPath}:tags`;
  try {
    await db.put("tags", { id, workspaceId: rootPath, tags });
  } catch (error) {
    if (isQuotaError(error)) {
      throw new QuotaExceededError("Failed to save tags: storage quota exceeded");
    }
    throw error;
  }
  const tree = await getWorkspaceTree();
  if (tree) {
    tree.tags = tags;
    await saveWorkspaceTree(tree);
  }
}

export async function saveManualOrder(rootPath: string, parent: string, paths: string[]): Promise<void> {
  const db = await getDB();
  const id = `${rootPath}:${parent}`;
  try {
    await db.put("manualOrder", { id, workspaceId: rootPath, parent, paths });
  } catch (error) {
    if (isQuotaError(error)) {
      throw new QuotaExceededError("Failed to save manual order: storage quota exceeded");
    }
    throw error;
  }
  const tree = await getWorkspaceTree();
  if (tree) {
    tree.manualOrder = { ...tree.manualOrder, [parent]: paths };
    await saveWorkspaceTree(tree);
  }
}

export async function renameWorkspaceTag(rootPath: string, oldName: string, newName: string, color: string): Promise<void> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const tags = { ...(tree.tags ?? {}) };
  if (tags[oldName]) {
    delete tags[oldName];
    tags[newName] = color;
    tree.tags = tags;
    await saveWorkspaceTags(tree.path, tags);
    await saveWorkspaceTree(tree);
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage && navigator.storage.persist) {
    return navigator.storage.persist();
  }
  return false;
}

export async function getStorageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (navigator.storage && navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
  }
  return null;
}