import type { WorkspaceEntryMetadata } from "../../shared/domain/workspace";

export type UpdateEntryMetadataInput = Partial<Pick<WorkspaceEntryMetadata, "tags" | "icon" | "favorite">>;

export type Entry = {
  name: string;
  path: string;
  kind: "directory" | "file";
  isEmpty?: boolean;
  modifiedMs?: number;
  metadata?: WorkspaceEntryMetadata;
  children?: Entry[];
};

function findWhere(entries: Entry[], predicate: (entry: Entry) => boolean): Entry | undefined {
  for (const entry of entries) {
    if (predicate(entry)) return entry;
    if (entry.children) {
      const found = findWhere(entry.children, predicate);
      if (found) return found;
    }
  }
  return undefined;
}

export function findEntry(entries: Entry[], path: string): Entry | undefined {
  return findWhere(entries, (entry) => entry.path === path);
}

function findDirectory(entries: Entry[], path: string): Entry | undefined {
  return findWhere(entries, (entry) => entry.path === path && entry.kind === "directory");
}

function updateEntries(
  entries: Entry[],
  targetPath: string,
  mutate: (entry: Entry) => Entry
): Entry[] {
  return entries.map((entry) => {
    if (entry.path === targetPath) return mutate(entry);
    if (entry.children) {
      return { ...entry, children: updateEntries(entry.children, targetPath, mutate) };
    }
    return entry;
  });
}

export function updateEntryInTree(
  entries: Entry[],
  targetPath: string,
  isEmpty: boolean,
  modifiedMs: number
): Entry[] {
  return updateEntries(entries, targetPath, (entry) => ({
    ...entry,
    isEmpty,
    modifiedMs,
  }));
}

export function addEntryToTree(
  entries: Entry[],
  targetPath: string,
  kind: "file" | "directory",
  isEmpty: boolean,
  modifiedMs: number,
  metadata?: WorkspaceEntryMetadata
): Entry[] {
  const parts = targetPath.split("/").filter(Boolean);
  if (parts.length === 1) {
    const name = parts[0];
    const exists = entries.some((e) => e.path === targetPath);
    if (exists) return entries;
    return [
      ...entries,
      { name, path: targetPath, kind, isEmpty, modifiedMs, metadata, children: kind === "directory" ? [] : undefined },
    ];
  }
  const parentPath = parts.slice(0, -1).join("/");
  if (!findDirectory(entries, parentPath)) {
    throw new Error("Parent directory does not exist");
  }
  const name = parts[parts.length - 1];
  const child = { name, path: targetPath, kind, isEmpty, modifiedMs, metadata, children: kind === "directory" ? [] : undefined };
  const insert = (items: Entry[]): Entry[] => items.map((entry) => {
    if (entry.path === parentPath && entry.kind === "directory") {
      const children = entry.children ?? [];
      if (children.some((child) => child.path === targetPath)) return entry;
      return { ...entry, children: [...children, child] };
    }
    return entry.children ? { ...entry, children: insert(entry.children) } : entry;
  });
  return insert(entries);
}

export function moveEntryInTree(entries: Entry[], sourcePath: string, destPath: string): Entry[] {
  const source = findEntry(entries, sourcePath);
  if (!source) return entries;
  const rebase = (entry: Entry): Entry => ({
    ...entry,
    path: destPath + entry.path.slice(sourcePath.length),
    ...(entry.children ? { children: entry.children.map(rebase) } : {}),
  });
  const entryToMove = rebase(source);
  entryToMove.name = destPath.split("/").pop() || destPath;
  const removeResult = removeEntryFromTree(entries, sourcePath);
  const destParts = destPath.split("/").filter(Boolean);
  if (destParts.length === 1) {
    return [...removeResult, entryToMove];
  }
  const parentPath = destParts.slice(0, -1).join("/");
  if (!findDirectory(removeResult, parentPath)) {
    throw new Error("Parent directory does not exist");
  }
  const insert = (items: Entry[]): Entry[] => items.map((entry) => entry.path === parentPath && entry.kind === "directory"
    ? { ...entry, children: [...(entry.children ?? []), entryToMove] }
    : entry.children ? { ...entry, children: insert(entry.children) } : entry);
  return insert(removeResult);
}

export function removeEntryFromTree(entries: Entry[], targetPath: string): Entry[] {
  return entries
    .map((entry) => {
      if (entry.path === targetPath) return null;
      if (entry.children) {
        const newChildren = removeEntryFromTree(entry.children, targetPath);
        if (newChildren !== entry.children) return { ...entry, children: newChildren };
      }
      return entry;
    })
    .filter(Boolean) as Entry[];
}

export function updateEntryMetadataInTree(
  entries: Entry[],
  targetPath: string,
  metadata: UpdateEntryMetadataInput
): Entry[] {
  return updateEntries(entries, targetPath, (entry) => ({
    ...entry,
    metadata: { ...entry.metadata, ...metadata },
  }));
}
