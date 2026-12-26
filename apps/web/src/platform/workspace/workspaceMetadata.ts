import { getDB } from "./db";
import { getWorkspaceTree, saveWorkspaceTree } from "./files";
import { QuotaExceededError, isQuotaError } from "./quota";
import type { WorkspaceTree } from "../../shared/domain/workspace";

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
