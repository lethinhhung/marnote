export * from "./workspace.js";
export * from "./links.js";
export * from "./search.js";
export * from "./search/index.js";
export * from "./searchQuery.js";
export * from "./buildSearchChoices.js";
export * from "./noteStats.js";
export * from "./editorCoords.js";
export * from "./emoji.js";
export { parentPath, isSameOrDescendant, rebasePath, ancestorPaths } from "./workspacePaths.js";

export function getWelcomeMessage(): string {
  return "A calm place for your notes, files, and ideas.";
}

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
