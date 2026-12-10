import { parentPath } from "../state/workspacePaths";
import { dropDestination } from "./treeDrop";
import { reorderedPaths, getSiblingPathsInOrder, type ExplorerSort } from "../sortEntries";
import type { Entry } from "../workspaceTypes";

/** Drop target marker used while a drag hovers blank space inside the tree. */
export const BLANK_DROP_TARGET = "__blank__";

export type DropAction =
  | { type: "reorder"; parent: string; paths: string[] }
  | { type: "move"; destination: string; folder: string }
  | { type: "none" };

type DropInput = {
  activePath: string;
  rowPath: string;
  rowKind: string | undefined;
  rowBounds: { top: number; height: number };
  clientX: number;
  clientY: number;
  treeBounds: { left: number; top: number; right: number; bottom: number };
  sort: ExplorerSort;
  entries: Entry[];
  manualOrder: Record<string, string[]>;
  blankFolder: string;
};

/** Resolve where a dragged item lands: reorder siblings, move into a folder, or none. */
export function resolveDrop(input: DropInput): DropAction {
  const { activePath, rowPath, rowKind, rowBounds, clientX, clientY, treeBounds, sort, entries, manualOrder, blankFolder } = input;
  if (clientX < treeBounds.left || clientX > treeBounds.right || clientY < treeBounds.top || clientY > treeBounds.bottom) {
    return { type: "none" };
  }
  if (rowPath) {
    const sameParent = parentPath(rowPath) === parentPath(activePath) && rowPath !== activePath;
    if (sort === "manual" && sameParent && (rowKind === "file" || rowKind === "directory")) {
      const { top, height } = rowBounds;
      const after = clientY >= top + height / 2;
      const edgeDrop = clientY <= top + height * 0.25 || clientY >= top + height * 0.75;
      if (rowKind === "file" || edgeDrop) {
        const parent = parentPath(rowPath);
        const paths = reorderedPaths(getSiblingPathsInOrder(entries, parent, sort, manualOrder), activePath, rowPath, after);
        if (paths.length) return { type: "reorder", parent, paths };
        return { type: "none" };
      }
    }
  }
  const folder = rowKind === "directory" ? rowPath : rowKind === "file" ? parentPath(rowPath) : blankFolder || parentPath(rowPath);
  const name = activePath.split("/").pop() || "";
  const destination = rowPath ? dropDestination(activePath, rowPath, rowKind) : blankFolder ? `${blankFolder}/${name}`.replace(/^\//, "") : name;
  if (destination && destination !== activePath) return { type: "move", destination, folder };
  return { type: "none" };
}

/** Drop target shown while hovering a row, or blank target when hovering empty tree space. */
export function rowDropTarget(activePath: string, rowPath: string, rowKind: string | undefined, sort: ExplorerSort): string {
  if (!rowPath) return "";
  const canReorder = sort === "manual" && rowPath !== activePath && parentPath(rowPath) === parentPath(activePath) && (rowKind === "file" || rowKind === "directory");
  const destination = dropDestination(activePath, rowPath, rowKind);
  return (destination || canReorder) ? rowPath : "";
}
