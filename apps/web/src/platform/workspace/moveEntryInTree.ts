import type { Entry } from "./treeMutations";

export function moveEntryInTree(entries: Entry[], sourcePath: string, destPath: string): Entry[] {
  let movedEntry: Entry | null = null;
  const removeResult = entries
    .map((entry) => {
      if (entry.path === sourcePath) {
        movedEntry = { ...entry, path: destPath, name: destPath.split("/").pop() || destPath };
        return null;
      }
      if (entry.children) {
        const newChildren = moveEntryInTree(entry.children, sourcePath, destPath);
        if (newChildren !== entry.children) {
          return { ...entry, children: newChildren };
        }
      }
      return entry;
    })
    .filter((entry): entry is Entry => entry !== null);

  const entryToMove = movedEntry;
  if (!entryToMove) return removeResult;

  const destParts = destPath.split("/").filter(Boolean);
  if (destParts.length === 1) {
    return [...removeResult, entryToMove];
  }
  const parentPath = destParts.slice(0, -1).join("/");
  return removeResult.map((entry) => {
    if (entry.path === parentPath && entry.kind === "directory") {
      return { ...entry, children: [...(entry.children ?? []), entryToMove] };
    }
    if (entry.children) {
      return { ...entry, children: moveEntryInTree(entry.children, sourcePath, destPath) };
    }
    return entry;
  });
}
