import type { WorkspaceTree } from "../shared/domain/workspace";
import { normalizePath } from "./workspace/path";
import { getWorkspaceTree, saveWorkspaceTree } from "./workspace/files";
import { addEntryToTree, updateEntryMetadataInTree } from "./workspace/treeMutations";
import type { UpdateEntryMetadataInput } from "./workspace/treeMutations";

export { QuotaExceededError } from "./workspace/quota";
export { exportWorkspace, importWorkspace, validateZipEntryPaths } from "./workspace/workspacePortability";
export { saveWorkspaceTags, saveManualOrder, renameWorkspaceTag } from "./workspace/workspaceMetadata";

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