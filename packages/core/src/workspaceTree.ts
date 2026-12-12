import type { WorkspaceFile, WorkspaceNode } from "./workspace.js";
import { normalizeWorkspacePath } from "./workspacePaths.js";

/** Build a stable nested tree, adding implicit parent directories as needed. */
export function buildWorkspaceTree(files: WorkspaceFile[]): WorkspaceNode[] {
  const root: WorkspaceNode = { name: "", path: "", kind: "directory", children: [] };
  for (const item of files) {
    const path = normalizeWorkspacePath(item.path);
    if (!path) continue;
    const parts = path.split("/");
    let children = root.children;
    let current = root;
    parts.forEach((name, index) => {
      const targetKind = index === parts.length - 1 ? (item.kind ?? "file") : "directory";
      let node = children.find((child) => child.name === name);
      if (!node) {
        node = { name, path: parts.slice(0, index + 1).join("/"), kind: targetKind, children: [] };
        children.push(node);
      } else if (targetKind === "directory") node.kind = "directory";
      current = node;
      children = current.children;
    });
  }
  const sort = (nodes: WorkspaceNode[]) => {
    nodes.sort((a, b) => Number(b.kind === "directory") - Number(a.kind === "directory") || a.name.localeCompare(b.name));
    nodes.forEach((node) => sort(node.children));
  };
  sort(root.children);
  return root.children;
}
