/** Normalize a workspace-relative path; reject absolute paths and traversal. */
export function normalizeWorkspacePath(input: string): string | null {
  const value = input.replace(/\\/g, "/");
  if (value.startsWith("/") || /^[a-zA-Z]:\//.test(value)) return null;
  const parts: string[] = [];
  for (const part of value.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join("/");
}

/** Show Markdown files plus everything under conventional docs/specs folders. */
export function isDocumentationPath(path: string): boolean {
  const normalized = normalizeWorkspacePath(path)?.toLowerCase();
  return !!normalized && (/\.md$/.test(normalized) || /^(docs|specs)\//.test(normalized));
}
