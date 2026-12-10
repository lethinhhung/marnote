export * from "./workspace.js";
export * from "./links.js";
export * from "./search.js";
export * from "./search/index.js";
export * from "./searchQuery.js";
export * from "./buildSearchChoices.js";

/** Parent folder of a workspace-relative path; root-level items have no parent. */
export function parentPath(path: string): string {
  return path.split("/").slice(0, -1).join("/");
}

/** True when path is root or lives beneath root. */
export function isSameOrDescendant(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`);
}

/** Rebase a path from source root to destination root; unchanged when unrelated. */
export function rebasePath(path: string, source: string, destination: string): string {
  if (!isSameOrDescendant(path, source)) return path;
  return `${destination}${path.slice(source.length)}`;
}

/** Every ancestor folder prefix of a path, from root to immediate parent. Set includeLeaf to also include the path itself. */
export function ancestorPaths(path: string, includeLeaf = false): string[] {
  const parts = path.split("/").filter(Boolean);
  const end = includeLeaf ? parts.length : parts.length - 1;
  return parts.slice(0, end).map((_, index) => parts.slice(0, index + 1).join("/"));
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function countCharacters(text: string): number {
  return text.length;
}

export function calculateReadingTime(words: number): number {
  return Math.max(1, Math.ceil(words / 220));
}

export interface NoteStats {
  words: number;
  characters: number;
  lines: number;
  readingTimeMinutes: number;
}

export function calculateNoteStats(text: string): NoteStats {
  const words = countWords(text);
  const characters = countCharacters(text);
  const lines = text.split("\n").length;
  const readingTimeMinutes = calculateReadingTime(words);
  return { words, characters, lines, readingTimeMinutes };
}

export function getWelcomeMessage(): string {
  return "A calm place for your notes, files, and ideas.";
}

const emojiByShortcode: Record<string, string> = {
  smile: "😄", grin: "😁", joy: "😂", laugh: "😆", wink: "😉", heart: "❤️",
  thumbsup: "👍", thumbsdown: "👎", clap: "👏", pray: "🙏", fire: "🔥",
  star: "⭐", tada: "🎉", rocket: "🚀", eyes: "👀", thinking: "🤔",
  sob: "😭", cry: "😢", wave: "👋", check: "✅", x: "❌", warning: "⚠️",
  coffee: "☕", sun: "☀️", moon: "🌙", dog: "🐶", cat: "🐱", pizza: "🍕",
};

export const emojiShortcodes = Object.keys(emojiByShortcode);
export const emojiShortcodeMap = emojiByShortcode;
export const emojiForShortcode = (shortcode: string) => emojiByShortcode[shortcode.toLowerCase()];
export const matchingEmojiShortcodes = (query: string) => emojiShortcodes.filter(name => name.includes(query.toLowerCase())).slice(0, 8);

export const initialMarkdown = `## Welcome to your note

This is your **Markdown editor**. Start typing, or use the toolbar to shape your thoughts.

### A few things to try

- Write a paragraph and make it **bold** or *italic*
- Organize ideas in a list
- Add a [link](https://example.com)

> Good notes make room for unfinished thoughts.

\`\`\`text
Use a code block for snippets or anything that benefits from a fixed-width typeface.
\`\`\`

- [ ] Capture an idea
- [ ] Come back to it later

---

Everything here is editable. Your content is represented as Markdown.`;

export interface EditorCoords {
  top: number;
  bottom: number;
  left: number;
  right?: number;
}

export interface EditorViewLike {
  coordsAtPos(position: number): EditorCoords;
}

export function calculateSlashPosition(
  editor: EditorViewLike,
  position: number,
  matchingCount: number,
): { top: number; left: number; maxHeight: number } {
  const cursor = editor.coordsAtPos(position);
  const below = window.innerHeight - cursor.bottom - 12;
  const above = cursor.top - 12;
  const opensAbove = above > below;
  const maxHeight = Math.max(60, Math.min(340, (opensAbove ? above : below) - 12));
  const menuHeight = Math.min(maxHeight, 40 + matchingCount * 45);
  return {
    top: Math.max(12, opensAbove ? cursor.top - menuHeight - 6 : cursor.bottom + 6),
    left: Math.max(12, Math.min(cursor.left, window.innerWidth - 282)),
    maxHeight,
  };
}
