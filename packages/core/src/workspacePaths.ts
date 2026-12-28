/** Walk path segments, collapsing `.` and `..`; returns null when `..` escapes the root. */
export function resolvePathSegments(parts: string[]): string[] | null {
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!resolved.length) return null;
      resolved.pop();
    } else resolved.push(part);
  }
  return resolved;
}

/** Normalize a workspace-relative path; reject absolute paths and traversal. */
export function normalizeWorkspacePath(input: string): string | null {
  const value = input.replace(/\\/g, "/");
  if (value.startsWith("/") || /^[a-zA-Z]:\//.test(value)) return null;
  const resolved = resolvePathSegments(value.split("/"));
  return resolved ? resolved.join("/") : null;
}

/** Show Markdown files plus everything under conventional docs/specs folders. */
export function isDocumentationPath(path: string): boolean {
  const normalized = normalizeWorkspacePath(path)?.toLowerCase();
  return !!normalized && (/\.md$/.test(normalized) || /^(docs|specs)\//.test(normalized));
}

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
