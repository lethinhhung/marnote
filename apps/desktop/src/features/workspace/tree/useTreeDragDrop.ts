import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { Entry } from "../workspaceTypes";
import type { ExplorerSort } from "../sortEntries";
import { BLANK_DROP_TARGET, resolveDrop, rowDropTarget } from "./treeDropTarget";
export { BLANK_DROP_TARGET } from "./treeDropTarget";

type Drag = { path: string; x: number; y: number; moved: boolean };
type DragStartEvent = { button: number; clientX: number; clientY: number };

type Options = {
  entries: Entry[];
  sort: ExplorerSort;
  manualOrder: Record<string, string[]>;
  setExpanded: Dispatch<SetStateAction<Set<string>>>;
  onMove: (source: string, destination: string) => Promise<boolean>;
  onReorder: (parent: string, paths: string[]) => Promise<boolean>;
};

/** Drag and drop behavior for the explorer tree: pointer tracking, drop target resolution,
 * manual reordering, moving items, and undoing the last move. */
export function useTreeDragDrop({ entries, sort, manualOrder, setExpanded, onMove, onReorder }: Options) {
  const [dragging, setDragging] = useState("");
  const [dropTarget, setDropTarget] = useState("");
  const [blankDropY, setBlankDropY] = useState<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const moveHistory = useRef<Array<{ source: string; destination: string }>>([]);
  const undoing = useRef(false);
  const skipClick = useRef(false);
  const blankDropFolder = useRef<string>("");

  useEffect(() => {
    const finish = async (event: globalThis.PointerEvent) => {
      const active = drag.current;
      if (!active) return;
      drag.current = null; setDragging("");
      setDropTarget("");
      setBlankDropY(null);
      if (!active.moved) return;
      skipClick.current = true;
      window.setTimeout(() => { skipClick.current = false; }, 0);
      const tree = document.querySelector<HTMLElement>(".file-tree");
      const bounds = tree?.getBoundingClientRect();
      if (!bounds || event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) return;
      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>(".tree-item");
      const rowBounds = row?.getBoundingClientRect();
      const action = resolveDrop({
        activePath: active.path,
        rowPath: row?.dataset.path || "",
        rowKind: row?.dataset.kind || undefined,
        rowBounds: rowBounds ? { top: rowBounds.top, height: rowBounds.height } : { top: 0, height: 0 },
        clientX: event.clientX,
        clientY: event.clientY,
        treeBounds: { left: bounds.left, top: bounds.top, right: bounds.right, bottom: bounds.bottom },
        sort,
        entries,
        manualOrder,
        blankFolder: blankDropFolder.current,
      });
      if (action.type === "reorder") {
        await onReorder(action.parent, action.paths);
        return;
      }
      blankDropFolder.current = "";
      if (action.type === "move") {
        if (action.folder) setExpanded(current => new Set(current).add(action.folder));
        if (await onMove(active.path, action.destination)) moveHistory.current.push({ source: active.path, destination: action.destination });
      }
    };
    const undoMove = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z" || event.shiftKey || undoing.current) return;
      if ((event.target as HTMLElement).closest?.("input, textarea, [contenteditable='true'], .ProseMirror")) return;
      const last = moveHistory.current.pop();
      if (!last) return;
      event.preventDefault();
      event.stopPropagation();
      undoing.current = true;
      void onMove(last.destination, last.source).then(success => { if (!success) moveHistory.current.push(last); }).finally(() => { undoing.current = false; });
    };
    const trackPointer = (event: globalThis.PointerEvent) => {
      if (!drag.current) return;
      if (Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) > 5) {
        drag.current.moved = true;
        setDragging(drag.current.path);
      }
      if (!drag.current.moved) { setDropTarget(""); return; }
      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>(".tree-item");
      const path = row?.dataset.path || "";
      if (row) {
        setDropTarget(rowDropTarget(drag.current.path, path, row.dataset.kind, sort));
        setBlankDropY(null);
        blankDropFolder.current = "";
      } else {
        const tree = document.querySelector<HTMLElement>(".file-tree");
        const bounds = tree?.getBoundingClientRect();
        const inTree = !!tree && !!bounds && event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
        setDropTarget(inTree ? BLANK_DROP_TARGET : "");
        setBlankDropY(inTree && tree && bounds ? event.clientY - bounds.top + tree.scrollTop : null);
        if (inTree) {
          const element = document.elementFromPoint(event.clientX, event.clientY);
          const folderUl = element?.closest<HTMLUListElement>("ul[data-folder-path]");
          blankDropFolder.current = folderUl?.dataset.folderPath ?? "";
        } else {
          blankDropFolder.current = "";
        }
      }
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("pointermove", trackPointer);
    window.addEventListener("keydown", undoMove);
    return () => { window.removeEventListener("pointerup", finish); window.removeEventListener("pointercancel", finish); window.removeEventListener("pointermove", trackPointer); window.removeEventListener("keydown", undoMove); };
  }, [onMove, onReorder, entries, sort, manualOrder, setExpanded]);

  const start = (path: string, event: DragStartEvent) => { if (event.button !== 0) return; skipClick.current = false; drag.current = { path, x: event.clientX, y: event.clientY, moved: false }; };

  const consumeSkipClick = () => { const skip = skipClick.current; skipClick.current = false; return skip; };

  return { dragging, dropTarget, blankDropY, start, consumeSkipClick };
}
