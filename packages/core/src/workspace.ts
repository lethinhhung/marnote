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

export { buildWorkspaceTree } from "./workspaceTree.js";
export { normalizeWorkspacePath, isDocumentationPath } from "./workspacePaths.js";

export { saveWorkspace, updateEntryEmptiness, updateSavedEntry } from "./workspaceMutations.js";
export type { SaveResult, WriteWorkspaceFile } from "./workspaceMutations.js";
