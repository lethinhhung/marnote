import { WorkspaceEntry, isMarkdownFile } from "./workspace.js";
import { parseQuery } from "./searchQuery.js";

export function collectMarkdownEntries(
  entries: WorkspaceEntry[],
  result: WorkspaceEntry[] = []
): WorkspaceEntry[] {
  for (const entry of entries) {
    if (entry.kind === "file" && isMarkdownFile(entry.name)) {
      result.push(entry);
    } else if (entry.kind === "directory" && entry.children) {
      collectMarkdownEntries(entry.children, result);
    }
  }
  return result;
}

export function getEntryTags(
  entry: WorkspaceEntry,
  tags: Map<string, string[]> | undefined
): string[] {
  if (!tags) return [];
  return tags.get(entry.path) ?? [];
}

export function getEntryContent(
  entry: WorkspaceEntry,
  contents: Map<string, string> | undefined
): string {
  if (!contents) return "";
  return contents.get(entry.path) ?? "";
}

export function makeExcerpt(content: string, query: string): string {
  const words = parseQuery(query);
  if (words.length === 0) {
    const trimmed = content.replace(/\s+/g, " ").trim();
    return trimmed.slice(0, 140) + (trimmed.length > 140 ? "…" : "");
  }

  const matches: { word: string; index: number; length: number }[] = [];
  for (const word of words) {
    const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedWord, "gi");
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      matches.push({ word, index: match.index, length: match[0].length });
      if (match[0].length === 0) break;
    }
  }

  if (matches.length === 0) return "";

  matches.sort((a, b) => a.index - b.index);
  const first = matches[0];
  const last = matches[matches.length - 1];
  const start = Math.max(0, first.index - 55);
  const end = Math.min(content.length, last.index + last.length + 85);
  return `${start ? "…" : ""}${content.slice(start, end).replace(/\s+/g, " ").trim()}${end < content.length ? "…" : ""}`;
}