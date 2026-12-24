export type WorkspaceFile = {
  path: string;
  kind?: "file" | "directory";
};

export type WorkspaceEntryMetadata = {
  tags?: string[];
  icon?: string;
  favorite?: boolean;
  createdMs?: number;
  updatedMs?: number;
};

export type WorkspaceNode = {
  name: string;
  path: string;
  kind: "file" | "directory";
  metadata?: WorkspaceEntryMetadata;
  children: WorkspaceNode[];
};

export type Entry = {
  name: string;
  path: string;
  kind: "directory" | "file";
  isEmpty?: boolean;
  modifiedMs?: number;
  metadata?: WorkspaceEntryMetadata;
  children?: Entry[];
};

export type WorkspaceTree = {
  name: string;
  path: string;
  entries: Entry[];
  tags?: Record<string, string>;
  manualOrder?: Record<string, string[]>;
};

export type WorkspaceTag = {
  name: string;
  color: string;
};

export const DEFAULT_TAG_COLOR = "#74856b";

/** Type guard: true only for Markdown file entries. */
export function isMarkdown(entry: Entry): boolean {
  return entry.kind === "file" && entry.path.toLocaleLowerCase().endsWith(".md");
}

/** Returns every entry in depth-first, tree order. */
export function flattenEntries(entries: Entry[] = []): Entry[] {
  return entries.flatMap((entry) => [entry, ...flattenEntries(entry.children)]);
}

/** Return a unique sibling path for a new entry, appending a numeric suffix on case-insensitive conflicts. */
export function uniqueCreatePath(entries: Entry[], path: string): string {
  const parentParts = path.split("/").slice(0, -1);
  const parent = parentParts.join("/").toLowerCase();
  const name = path.split("/").pop() || path;
  const extensionMatch = name.match(/\.md$/i);
  const extension = extensionMatch ? extensionMatch[0] : "";
  const stem = extension ? name.slice(0, -extension.length) : name;
  const allEntries = flattenEntries(entries);
  const siblings = allEntries.filter(
    (entry) => entry.path.split("/").slice(0, -1).join("/").toLowerCase() === parent,
  );
  const existing = new Set<string>();
  for (const entry of siblings) {
    const entryName = entry.name.toLowerCase();
    existing.add(entryName);
    if (entry.kind === "file") {
      const entryExtensionMatch = entry.name.match(/\.md$/i);
      const entryExtension = entryExtensionMatch ? entryExtensionMatch[0] : "";
      const entryStem = entryExtension ? entry.name.slice(0, -entryExtension.length) : entry.name;
      existing.add(entryStem.toLowerCase());
    }
  }
  if (!existing.has(name.toLowerCase()) && !existing.has(stem.toLowerCase())) return path;
  let suffix = 1;
  while (
    existing.has(`${stem}-${suffix}${extension}`.toLowerCase()) ||
    existing.has(`${stem}-${suffix}`.toLowerCase())
  ) {
    suffix++;
  }
  return [...parentParts, `${stem}-${suffix}${extension}`].filter(Boolean).join("/");
}

export { buildWorkspaceTree } from "./workspaceTree.js";
export { normalizeWorkspacePath, isDocumentationPath, parentPath, isSameOrDescendant, rebasePath, ancestorPaths } from "./workspacePaths.js";

export { saveWorkspace, updateEntryEmptiness, updateSavedEntry } from "./workspaceMutations.js";
export type { SaveResult, WriteWorkspaceFile } from "./workspaceMutations.js";
