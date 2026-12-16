import type { Entry, WorkspaceTree } from "./workspace.js";
import type { SearchFilter, SearchResults } from "./search.js";

export type CopyNoteValue = "link" | "relative-path" | "full-path";

export type Choice = {
  id: string;
  label: string;
  run: () => void;
  type: "note" | "folder" | "command" | "tag" | "create";
  entry?: Entry;
  subtitle?: string;
  excerpt?: string;
  source?: string;
  count?: number;
};

type Command =
  | { label: string; kind: "capture"; enabled: (tree: WorkspaceTree | null, currentPath: string) => boolean }
  | { label: string; kind: CopyNoteValue; enabled: (tree: WorkspaceTree | null, currentPath: string) => boolean };

const commands: Command[] = [
  { label: "Quick Capture new note…", kind: "capture", enabled: (tree) => !!tree },
  { label: "Copy internal link to note", kind: "link", enabled: (_, currentPath) => !!currentPath },
  { label: "Copy relative path", kind: "relative-path", enabled: (_, currentPath) => !!currentPath },
  { label: "Copy full path", kind: "full-path", enabled: (_, currentPath) => !!currentPath },
];

const isIncompleteFilter = (title: string) => /^\s*(tag|in|type):/i.test(title);

type Params = {
  matches: SearchResults;
  trimmed: string;
  createTitle: string;
  parsedQuery: SearchFilter;
  tree: WorkspaceTree | null;
  currentPath: string;
  onSelect: (entry: Entry) => void;
  onCreate: (title: string) => void;
  onCapture: () => void;
  onCopy: (value: CopyNoteValue) => void;
  onTagSelect: (name: string) => void;
};

function buildNoteChoices(matches: SearchResults, onSelect: (entry: Entry) => void): Choice[] {
  return matches.notes.slice(0, 6).map((item) => ({
    id: item.entry.path,
    label: item.entry.name,
    subtitle: item.entry.path,
    excerpt: item.excerpt,
    source: item.source,
    type: "note" as const,
    entry: item.entry,
    run: () => onSelect(item.entry),
  }));
}

function buildFolderChoices(matches: SearchResults, onSelect: (entry: Entry) => void): Choice[] {
  return matches.folders.slice(0, 3).map((entry) => ({
    id: entry.path,
    label: entry.name,
    subtitle: entry.path,
    type: "folder" as const,
    entry,
    run: () => onSelect(entry),
  }));
}

function buildCommandChoices(p: Pick<Params, "trimmed" | "tree" | "currentPath" | "onCapture" | "onCopy">): Choice[] {
  return commands
    .filter((cmd) => cmd.enabled(p.tree, p.currentPath) && (!p.trimmed || cmd.label.toLocaleLowerCase().includes(p.trimmed.toLocaleLowerCase())))
    .map((command) => ({
      id: command.label,
      label: command.label,
      type: "command" as const,
      run: command.kind === "capture" ? p.onCapture : () => p.onCopy(command.kind),
    }));
}

function buildTagChoices(matches: SearchResults, onTagSelect: (name: string) => void): Choice[] {
  return matches.tags.slice(0, 6).map((tag) => ({
    id: `tag:${tag.name}`,
    label: `#${tag.name}`,
    count: tag.count,
    type: "tag" as const,
    run: () => onTagSelect(tag.name),
  }));
}

function shouldShowCreateChoice(p: Pick<Params, "tree" | "createTitle" | "parsedQuery" | "matches">): boolean {
  if (!p.tree || !p.createTitle) return false;
  if (p.parsedQuery.tag || p.parsedQuery.folder || p.parsedQuery.type) return false;
  if (isIncompleteFilter(p.createTitle)) return false;
  if (p.createTitle.includes("/") || p.createTitle.includes("\\")) return false;
  if (p.createTitle.length >= 100) return false;
  const normalizedCreateTitle = p.createTitle.replace(/\.md$/i, "").toLocaleLowerCase();
  if (p.matches.notes.some((item) => item.entry.name.replace(/\.md$/i, "").toLocaleLowerCase() === normalizedCreateTitle)) return false;
  return true;
}

export function buildSearchChoices(p: Params): Choice[] {
  const result: Choice[] = [];
  result.push(...buildNoteChoices(p.matches, p.onSelect), ...buildFolderChoices(p.matches, p.onSelect));
  result.push(...buildCommandChoices(p), ...buildTagChoices(p.matches, p.onTagSelect));
  if (shouldShowCreateChoice(p)) result.push({ id: "create", label: `Create new note “${p.createTitle}”`, type: "create", run: () => p.onCreate(p.createTitle) });
  return result;
}