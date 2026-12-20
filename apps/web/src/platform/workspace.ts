import type { WorkspaceTree } from "../shared/domain/workspace";
import { normalizePath } from "./workspace/path";
import { getDB } from "./workspace/db";
import { QuotaExceededError, isQuotaError } from "./workspace/quota";
import { addEntryToTree, updateEntryMetadataInTree } from "./workspace/treeMutations";
import type { UpdateEntryMetadataInput } from "./workspace/treeMutations";
import { getWorkspaceTree, saveWorkspaceTree } from "./workspace/files";

export { QuotaExceededError } from "./workspace/quota";
export { exportWorkspace, importWorkspace, validateZipEntryPaths } from "./workspace/workspacePortability";

export type { ReadResult, MarkdownDownloadResult } from "./workspace/files";
export type { UpdateEntryMetadataInput } from "./workspace/treeMutations";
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

async function saveMetadataRecord(
  rootPath: string,
  store: "tags" | "manualOrder",
  id: string,
  value: Record<string, unknown>,
  message: string,
  applyToTree: (tree: WorkspaceTree) => void,
): Promise<void> {
  const db = await getDB();
  try {
    await db.put(store, { id, workspaceId: rootPath, ...value } as never);
  } catch (error) {
    if (isQuotaError(error)) {
      throw new QuotaExceededError(`Failed to save ${message}: storage quota exceeded`);
    }
    throw error;
  }
  const tree = await getWorkspaceTree();
  if (tree) {
    applyToTree(tree);
    await saveWorkspaceTree(tree);
  }
}

export async function saveWorkspaceTags(rootPath: string, tags: Record<string, string>): Promise<void> {
  await saveMetadataRecord(rootPath, "tags", `${rootPath}:tags`, { tags }, "tags", tree => {
    tree.tags = tags;
  });
}

export async function saveManualOrder(rootPath: string, parent: string, paths: string[]): Promise<void> {
  await saveMetadataRecord(rootPath, "manualOrder", `${rootPath}:${parent}`, { parent, paths }, "manual order", tree => {
    tree.manualOrder = { ...tree.manualOrder, [parent]: paths };
  });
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