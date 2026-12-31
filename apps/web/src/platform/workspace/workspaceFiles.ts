import type { WorkspaceEntryMetadata } from "../../shared/domain/workspace";
import { normalizePath } from "./path";
import { findEntry, updateEntryInTree, addEntryToTree, moveEntryInTree, removeEntryFromTree } from "./treeMutations";
import { getDB } from "./db";
import { getWorkspaceTree, saveWorkspaceTree, getFile, withQuota } from "./workspaceTree";

async function deleteFileRecord(workspaceId: string, path: string): Promise<void> {
  const db = await getDB();
  const normalizedPath = normalizePath(path);
  const id = `${workspaceId}:${normalizedPath}`;
  await db.delete("files", id);
}

export async function putFile(workspaceId: string, path: string, content: string, modifiedMs: number): Promise<void> {
  const db = await getDB();
  const normalizedPath = normalizePath(path);
  const id = `${workspaceId}:${normalizedPath}`;
  await withQuota("write file", () =>
    db.put("files", { id, workspaceId, path: normalizedPath, content, modifiedMs })
  );
}

export async function listFiles(workspaceId: string): Promise<Array<{ path: string; content: string; modifiedMs: number }>> {
  const db = await getDB();
  const records = await db.getAllFromIndex("files", "by-workspace", workspaceId);
  return records.map(r => ({ path: r.path, content: r.content, modifiedMs: r.modifiedMs }));
}

export async function writeFile(rootPath: string, path: string, content: string, expectedContent: string): Promise<void> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedPath = normalizePath(path);
  const file = await getFile(tree.path, normalizedPath);
  if (file && file.content !== expectedContent) {
    throw new Error("File was modified externally");
  }
  await putFile(tree.path, normalizedPath, content, Date.now());
  tree.entries = updateEntryInTree(tree.entries, normalizedPath, content.length === 0, Date.now());
  await saveWorkspaceTree(tree);
}

export async function createFile(rootPath: string, path: string, content = ""): Promise<string> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedPath = normalizePath(path);
  await putFile(tree.path, normalizedPath, content, Date.now());
  tree.entries = addEntryToTree(tree.entries, normalizedPath, "file", content.length === 0, Date.now());
  await saveWorkspaceTree(tree);
  return normalizedPath;
}

export async function moveFile(rootPath: string, source: string, destination: string): Promise<void> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedSource = normalizePath(source);
  const normalizedDest = normalizePath(destination);
  if (normalizedSource === normalizedDest) return;
  const entry = findEntry(tree.entries, normalizedSource);
  if (entry?.kind === "directory") {
    if (normalizedDest.startsWith(`${normalizedSource}/`)) throw new Error("Cannot move a folder into itself");
    const files = (await listFiles(tree.path)).filter(file => file.path.startsWith(`${normalizedSource}/`));
    for (const file of files) {
      const destinationPath = normalizedDest + file.path.slice(normalizedSource.length);
      await putFile(tree.path, destinationPath, file.content, Date.now());
    }
    for (const file of files) await deleteFileRecord(tree.path, file.path);
  } else {
    const file = await getFile(tree.path, normalizedSource);
    if (!file) throw new Error(`File not found: ${source}`);
    await putFile(tree.path, normalizedDest, file.content, Date.now());
    await deleteFileRecord(tree.path, normalizedSource);
  }
  tree.entries = moveEntryInTree(tree.entries, normalizedSource, normalizedDest);
  await saveWorkspaceTree(tree);
}

async function addToTrash(
  workspaceId: string,
  path: string,
  kind: "file" | "directory",
  content: string | undefined,
  metadata: WorkspaceEntryMetadata | undefined,
  restorable: boolean
): Promise<void> {
  const db = await getDB();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  await withQuota("move to trash", () =>
    db.put("trash", { id, workspaceId, path, kind, content, metadata, deletedAt: Date.now(), restorable })
  );
}

export async function deleteFile(rootPath: string, path: string): Promise<string> {
  const tree = await getWorkspaceTree();
  if (!tree) throw new Error("Workspace not initialized");
  const normalizedPath = normalizePath(path);
  const file = await getFile(tree.path, normalizedPath);
  if (!file) throw new Error(`File not found: ${path}`);
  await deleteFileRecord(tree.path, normalizedPath);
  const entry = findEntry(tree.entries, normalizedPath);
  if (entry?.metadata) {
    await addToTrash(tree.path, normalizedPath, "file", file.content, entry.metadata, true);
  }
  tree.entries = removeEntryFromTree(tree.entries, normalizedPath);
  await saveWorkspaceTree(tree);
  return normalizedPath;
}
