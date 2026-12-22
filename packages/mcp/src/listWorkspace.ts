import { collectWorkspaceEntries, type ResolvedWorkspace, type WorkspaceEntry } from "./workspace.js";

export interface ListedEntry {
  name: string;
  path: string;
  kind: "directory" | "file";
}

export interface WorkspacePage {
  entries: ListedEntry[];
  offset: number;
  nextOffset: number | null;
}

const MAX_PAGE_SIZE = 500;

function flattenWorkspaceEntries(entries: WorkspaceEntry[]): ListedEntry[] {
  const result: ListedEntry[] = [];

  function walk(items: WorkspaceEntry[]): void {
    for (const item of items) {
      result.push({ name: item.name, path: item.path, kind: item.kind });
      if (item.children) walk(item.children);
    }
  }

  walk(entries);
  return result;
}

export async function listWorkspace(
  workspace: ResolvedWorkspace,
  offset = 0,
  limit = 200
): Promise<WorkspacePage> {
  const pageSize = Math.min(Math.max(1, limit), MAX_PAGE_SIZE);
  const start = Math.max(0, offset);
  const all = flattenWorkspaceEntries(await collectWorkspaceEntries(workspace.root, workspace.root));
  const page = all.slice(start, start + pageSize);
  return {
    entries: page,
    offset: start,
    nextOffset: start + pageSize < all.length ? start + pageSize : null,
  };
}
