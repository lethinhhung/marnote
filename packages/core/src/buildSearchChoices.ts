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

export function buildSearchChoices({
  matches,
  trimmed,
  createTitle,
  parsedQuery,
  tree,
  currentPath,
  onSelect,
  onCreate,
  onCapture,
  onCopy,
  onTagSelect,
}: {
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
}): Choice[] {
  const result: Choice[] = [];
  for (const item of matches.notes.slice(0, 6))
    result.push({
      id: item.entry.path,
      label: item.entry.name,
      subtitle: item.entry.path,
      excerpt: item.excerpt,
      source: item.source,
      type: "note",
      entry: item.entry,
      run: () => onSelect(item.entry),
    });
  for (const entry of matches.folders.slice(0, 3))
    result.push({ id: entry.path, label: entry.name, subtitle: entry.path, type: "folder", entry, run: () => onSelect(entry) });
  for (const command of commands.filter(
    (cmd) => cmd.enabled(tree, currentPath) && (!trimmed || cmd.label.toLocaleLowerCase().includes(trimmed.toLocaleLowerCase())),
  ))
    result.push({
      id: command.label,
      label: command.label,
      type: "command",
      run: command.kind === "capture" ? onCapture : () => onCopy(command.kind),
    });
  for (const tag of matches.tags.slice(0, 6))
    result.push({ id: `tag:${tag.name}`, label: `#${tag.name}`, count: tag.count, type: "tag", run: () => onTagSelect(tag.name) });
  const isIncomplete = isIncompleteFilter(createTitle);
  if (
    tree &&
    createTitle &&
    !parsedQuery.tag &&
    !parsedQuery.folder &&
    !parsedQuery.type &&
    !isIncomplete &&
    !createTitle.includes("/") &&
    !createTitle.includes("\\") &&
    createTitle.length < 100 &&
    !matches.notes.some((item) => item.entry.name.replace(/\.md$/i, "").toLocaleLowerCase() === createTitle.toLocaleLowerCase())
  )
    result.push({ id: "create", label: `Create new note “${createTitle}”`, type: "create", run: () => onCreate(createTitle) });
  return result;
}