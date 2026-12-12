import { getDB } from "./db";
import { putFile, getWorkspaceTree, saveWorkspaceTree } from "./files";
import { addEntryToTree } from "./treeMutations";
import type { WorkspaceEntryMetadata } from "../../shared/domain/workspace";

export type TrashItem = {
  id: string;
  path: string;
  kind: "file" | "directory";
  content?: string;
  metadata?: WorkspaceEntryMetadata;
  deletedAt: number;
  restorable: boolean;
};

export async function listTrash(rootPath: string): Promise<TrashItem[]> {
  const db = await getDB();
  const records = await db.getAllFromIndex("trash", "by-workspace", rootPath);
  return records.map(r => ({
    id: r.id,
    path: r.path,
    kind: r.kind,
    content: r.content,
    metadata: r.metadata,
    deletedAt: r.deletedAt,
    restorable: r.restorable,
  }));
}

export async function restoreTrash(rootPath: string, id: string): Promise<void> {
  const db = await getDB();
  const record = await db.get("trash", id);
  if (!record || record.workspaceId !== rootPath) throw new Error("Trash item not found");
  if (record.kind === "file" && record.content !== undefined) {
    await putFile(rootPath, record.path, record.content, Date.now());
    const tree = await getWorkspaceTree();
    if (tree) {
      tree.entries = addEntryToTree(tree.entries, record.path, "file", false, Date.now(), record.metadata);
      await saveWorkspaceTree(tree);
    }
  }
  await db.delete("trash", id);
}

export async function emptyTrash(rootPath: string): Promise<void> {
  const db = await getDB();
  const records = await db.getAllFromIndex("trash", "by-workspace", rootPath);
  for (const record of records) {
    await db.delete("trash", record.id);
  }
}