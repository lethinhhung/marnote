import { flattenEntries, isMarkdown, type Entry, type WorkspaceTree } from "./workspace.js";
import { parseSearchQuery, hasWords, folderMatches, type MatchSource, type SearchFilter } from "./searchQuery.js";
import { makeExcerpt } from "./searchUtils.js";

export type NoteMatch = { entry: Entry; excerpt: string; score: number; source: MatchSource };
export type SearchResults = { notes: NoteMatch[]; folders: Entry[]; tags: { name: string; count: number }[] };
export { type MatchSource, type SearchFilter, parseSearchQuery };

export type ReadResult = { path: string; content: string; modifiedMs?: number };

type CachedNote = { modifiedMs?: number; content: string };
const indexes = new Map<string, Map<string, CachedNote>>();

export function updateSearchIndexContent(root: string, path: string, content: string, modifiedMs?: number) {
  const index = indexes.get(root) ?? new Map<string, CachedNote>();
  indexes.set(root, index);
  index.set(path, { modifiedMs, content });
}

export async function loadSearchIndex(tree: WorkspaceTree, read: (root: string, path: string) => Promise<ReadResult>) {
  const index = indexes.get(tree.path) ?? new Map<string, CachedNote>();
  indexes.set(tree.path, index);
  const notes = flattenEntries(tree.entries).filter(isMarkdown);
  await Promise.all(notes.map(async entry => {
    const cached = index.get(entry.path);
    if (cached && cached.modifiedMs === entry.modifiedMs) return;
    try {
      const result = await read(tree.path, entry.path);
      index.set(entry.path, { modifiedMs: result.modifiedMs, content: result.content });
    } catch {
      if (!cached) index.set(entry.path, { modifiedMs: entry.modifiedMs, content: "" });
    }
  }));
  const paths = new Set(notes.map(entry => entry.path));
  for (const path of index.keys()) if (!paths.has(path)) index.delete(path);
  return Object.fromEntries([...index].map(([path, note]) => [path, note.content]));
}

export function searchWorkspace(entries: Entry[] = [], query: string, contents: Record<string, string> = {}): SearchResults {
  const filter = parseSearchQuery(query);
  if (!filter.text && !filter.tag && !filter.folder && !filter.type) return { notes: [], folders: [], tags: [] };
  const all = flattenEntries(entries);
  const words = filter.text.split(/\s+/).filter(Boolean);
  const notes = all.filter(isMarkdown).filter(entry => folderMatches(entry.path, filter.folder) && (!filter.type || filter.type === "note"))
    .map(entry => makeNoteMatch(entry, words, filter, contents[entry.path] ?? ""))
    .filter((match): match is NoteMatch => !!match)
    .sort((a, b) => b.score - a.score || (b.entry.modifiedMs ?? 0) - (a.entry.modifiedMs ?? 0));
  const folders = all.filter(entry => entry.kind === "directory" && (!filter.type || filter.type === "folder") && folderMatches(entry.path, filter.folder))
    .filter(entry => !words.length || hasWords(`${entry.name} ${entry.path}`.toLocaleLowerCase(), words));
  const tags = collectTags(all, filter, words);
  return { notes, folders, tags };
}

export function excerptQueryFor(filter: SearchFilter, source: string | undefined): string {
  if (filter.text) return filter.text;
  if (source === "Tag" && filter.tag) return filter.tag;
  if (source === "Folder" && filter.folder) return filter.folder;
  return "";
}

function makeNoteMatch(entry: Entry, words: string[], filter: SearchFilter, content: string): NoteMatch | null {
  const title = entry.name.replace(/\.md$/i, "").toLocaleLowerCase();
  const path = entry.path.toLocaleLowerCase();
  const tagNames = entry.metadata?.tags ?? [];
  const tagText = tagNames.join(" ").toLocaleLowerCase();
  if (filter.tag && !tagNames.some(tag => tag.toLocaleLowerCase() === filter.tag)) return null;
  const source: MatchSource = words.length
    ? hasWords(title, words) ? "Title" : hasWords(path, words) ? "Folder" : hasWords(tagText, words) ? "Tag" : "Content"
    : filter.tag ? "Tag" : filter.folder ? "Folder" : "Content";
  const combinedLower = `${title} ${path} ${tagText} ${content}`.toLocaleLowerCase();
  if (words.length && !hasWords(combinedLower, words)) return null;
  const score = source === "Title" ? 100 : source === "Folder" ? 70 : source === "Tag" ? 50 : 20;
  const titleText = entry.name.replace(/\.md$/i, "");
  const pathText = entry.path;
  const tagTextOriginal = tagNames.join(" ");
  const combinedText = `${titleText} ${pathText} ${tagTextOriginal} ${content}`;
  const sourceText = source === "Title" ? titleText : source === "Folder" ? pathText : source === "Tag" ? tagTextOriginal : combinedText;
  const excerptQuery = excerptQueryFor(filter, source);
  return { entry, excerpt: makeExcerpt(sourceText, excerptQuery), score, source };
}

function collectTags(entries: Entry[], filter: SearchFilter, words: string[]) {
  const counts = new Map<string, number>();
  for (const entry of entries.filter(isMarkdown)) {
    if (!folderMatches(entry.path, filter.folder) || (filter.type && filter.type !== "note")) continue;
    for (const tag of new Set(entry.metadata?.tags ?? [])) {
      const tagName = tag.toLocaleLowerCase();
      if (filter.tag ? tagName === filter.tag : words.some(word => tagName.includes(word))) counts.set(tagName, (counts.get(tagName) ?? 0) + 1);
    }
  }
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}