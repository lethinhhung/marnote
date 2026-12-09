import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTreeDragDrop } from "./useTreeDragDrop";
import { resolveDrop, rowDropTarget } from "./treeDropTarget";
import type { ExplorerSort } from "../sortEntries";
import type { Entry } from "../workspaceTypes";

class FakePointerEvent extends MouseEvent {}
(globalThis as { PointerEvent?: unknown }).PointerEvent = FakePointerEvent;

const nestedEntries: Entry[] = [
  { name: "Folder", path: "Folder", kind: "directory", children: [{ name: "Active.md", path: "Folder/Active.md", kind: "file" }] },
  { name: "Other.md", path: "Other.md", kind: "file" },
  { name: "Deep", path: "Deep", kind: "directory", children: [{ name: "Nested.md", path: "Deep/Nested.md", kind: "file" }] },
];

const siblingEntries: Entry[] = [{ name: "A.md", path: "A.md", kind: "file" }, { name: "B.md", path: "B.md", kind: "file" }];

type DragResult = { current: ReturnType<typeof useTreeDragDrop> };

function mountTreeDom(items: Array<{ path: string; kind: string }>) {
  document.body.innerHTML = `<ul class="file-tree">${items.map(item => `<li><button class="tree-item" data-kind="${item.kind}" data-path="${item.path}"></button></li>`).join("")}</ul>`;
  const tree = document.querySelector(".file-tree") as HTMLElement;
  tree.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 400, width: 200, height: 400, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
}

function mountNestedTreeDom() {
  document.body.innerHTML = `
    <ul class="file-tree" data-folder-path="">
      <li><button class="tree-item" data-kind="directory" data-path="Folder"></button></li>
      <li>
        <ul class="tree-children" data-folder-path="Folder">
          <li><button class="tree-item" data-kind="file" data-path="Folder/Active.md"></button></li>
        </ul>
      </li>
      <li><button class="tree-item" data-kind="file" data-path="Other.md"></button></li>
    </ul>
  `;
  const tree = document.querySelector(".file-tree") as HTMLElement;
  tree.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 400, width: 200, height: 400, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
}

function item(path: string) {
  const button = document.querySelector<HTMLButtonElement>(`.tree-item[data-path="${path}"]`);
  if (!button) throw new Error(`Missing tree item ${path}`);
  return button;
}

function renderDragDrop(entries: Entry[], sort: ExplorerSort, manualOrder: Record<string, string[]> = {}) {
  const onMove = vi.fn().mockResolvedValue(true);
  const onReorder = vi.fn().mockResolvedValue(true);
  const setExpanded = vi.fn();
  const hook = renderHook(() => useTreeDragDrop({ entries, sort, manualOrder, setExpanded, onMove, onReorder }));
  return { ...hook, onMove, onReorder, setExpanded };
}

async function drag(result: DragResult, source: string, target: string | null, end = { clientX: 20, clientY: 20 }) {
  document.elementFromPoint = vi.fn(() => (target ? item(target) : null));
  act(() => { result.current.start(source, { button: 0, clientX: 0, clientY: 0 }); });
  await act(async () => {
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 20, clientY: 20 }));
    window.dispatchEvent(new PointerEvent("pointerup", end));
  });
}

async function dragToBlankSpaceInFolder(result: DragResult, source: string, folderPath: string, end = { clientX: 20, clientY: 20 }) {
  const folderUl = document.querySelector<HTMLUListElement>(`ul[data-folder-path="${folderPath}"]`);
  if (!folderUl) throw new Error(`Missing folder ul for ${folderPath}`);
  document.elementFromPoint = vi.fn(() => folderUl);
  act(() => { result.current.start(source, { button: 0, clientX: 0, clientY: 0 }); });
  await act(async () => {
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 20, clientY: 20 }));
    window.dispatchEvent(new PointerEvent("pointerup", end));
  });
}

describe("useTreeDragDrop", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("moves a note into the folder of the note it is dropped on", async () => {
    mountTreeDom([{ path: "Other.md", kind: "file" }, { path: "Deep/Nested.md", kind: "file" }]);
    const { result, onMove } = renderDragDrop(nestedEntries, "name");

    await drag(result, "Folder/Active.md", "Deep/Nested.md");

    expect(onMove).toHaveBeenCalledWith("Folder/Active.md", "Deep/Active.md");
  });

  it("moves a note to the workspace root when dropped on blank tree space", async () => {
    mountTreeDom([{ path: "Other.md", kind: "file" }]);
    const { result, onMove } = renderDragDrop(nestedEntries, "name");

    await drag(result, "Folder/Active.md", null);

    expect(onMove).toHaveBeenCalledWith("Folder/Active.md", "Active.md");
  });

  it("moves a note into a folder when dropped on blank space inside that folder", async () => {
    mountNestedTreeDom();
    const { result, onMove } = renderDragDrop(nestedEntries, "name");

    await dragToBlankSpaceInFolder(result, "Other.md", "Folder");

    expect(onMove).toHaveBeenCalledWith("Other.md", "Folder/Other.md");
  });

  it("reorders siblings when manual order is active", async () => {
    mountTreeDom([{ path: "A.md", kind: "file" }, { path: "B.md", kind: "file" }]);
    const { result, onReorder, onMove } = renderDragDrop(siblingEntries, "manual");

    await drag(result, "A.md", "B.md");

    expect(onReorder).toHaveBeenCalledWith("", ["B.md", "A.md"]);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("preserves existing manual order when reordering siblings", async () => {
    const entries: Entry[] = [
      { name: "c.md", path: "c.md", kind: "file" },
      { name: "a.md", path: "a.md", kind: "file" },
      { name: "b.md", path: "b.md", kind: "file" },
      { name: "z.md", path: "z.md", kind: "file" },
    ];
    const manualOrder = { "": ["c.md", "a.md", "b.md", "z.md"] };
    mountTreeDom([{ path: "a.md", kind: "file" }, { path: "b.md", kind: "file" }]);
    const { result, onReorder } = renderDragDrop(entries, "manual", manualOrder);

    await drag(result, "z.md", "a.md");

    expect(onReorder).toHaveBeenCalledWith("", ["c.md", "a.md", "z.md", "b.md"]);
  });

  it("ignores a drop released outside the tree", async () => {
    mountTreeDom([{ path: "Other.md", kind: "file" }]);
    const { result, onMove } = renderDragDrop(nestedEntries, "name");

    await drag(result, "Folder/Active.md", "Other.md", { clientX: 500, clientY: 500 });

    expect(onMove).not.toHaveBeenCalled();
  });

  it("undoes the last move with Ctrl+Z", async () => {
    mountTreeDom([{ path: "Deep/Nested.md", kind: "file" }]);
    const { result, onMove } = renderDragDrop(nestedEntries, "name");

    await drag(result, "Folder/Active.md", "Deep/Nested.md");
    expect(onMove).toHaveBeenCalledWith("Folder/Active.md", "Deep/Active.md");

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true }));
    });

    expect(onMove).toHaveBeenLastCalledWith("Deep/Active.md", "Folder/Active.md");
  });

  it("reports the dragged path and drop target while dragging", async () => {
    mountTreeDom([{ path: "Deep/Nested.md", kind: "file" }]);
    const { result } = renderDragDrop(nestedEntries, "name");

    document.elementFromPoint = vi.fn(() => item("Deep/Nested.md"));
    act(() => { result.current.start("Folder/Active.md", { button: 0, clientX: 0, clientY: 0 }); });
    await act(async () => { window.dispatchEvent(new PointerEvent("pointermove", { clientX: 20, clientY: 20 })); });

    expect(result.current.dragging).toBe("Folder/Active.md");
    expect(result.current.dropTarget).toBe("Deep/Nested.md");
  });

  describe("rowDropTarget", () => {
    it("returns the row path when dropDestination resolves a destination", () => {
      expect(rowDropTarget("notes/draft.md", "archive", "file", "name")).toBe("archive");
    });

    it("returns the row path when manual reorder is allowed", () => {
      expect(rowDropTarget("A.md", "B.md", "file", "manual")).toBe("B.md");
    });

    it("returns empty when no destination and no reorder", () => {
      expect(rowDropTarget("A.md", "B.md", "file", "name")).toBe("");
    });

    it("returns empty for a blank target", () => {
      expect(rowDropTarget("A.md", "", undefined, "name")).toBe("");
    });
  });

  describe("resolveDrop", () => {
    const entries: Entry[] = [
      { name: "A.md", path: "A.md", kind: "file" },
      { name: "B.md", path: "B.md", kind: "file" },
      { name: "Folder", path: "Folder", kind: "directory" },
    ];
    const treeBounds = { left: 0, top: 0, right: 200, bottom: 400 };
    const rowBounds = { top: 0, height: 100 };

    it("returns none when dropped outside the tree bounds", () => {
      const result = resolveDrop({
        activePath: "A.md", rowPath: "B.md", rowKind: "file", rowBounds, clientX: 500, clientY: 500,
        treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
      });
      expect(result).toEqual({ type: "none" });
    });

    it("reorders siblings under manual sort", () => {
      const result = resolveDrop({
        activePath: "A.md", rowPath: "B.md", rowKind: "file", rowBounds, clientX: 20, clientY: 60,
        treeBounds, sort: "manual",
        entries: [{ name: "A.md", path: "A.md", kind: "file" }, { name: "B.md", path: "B.md", kind: "file" }],
        manualOrder: { "": ["A.md", "B.md"] }, blankFolder: "",
      });
      expect(result).toEqual({ type: "reorder", parent: "", paths: ["B.md", "A.md"] });
    });

    it("moves a file into a folder target", () => {
      const result = resolveDrop({
        activePath: "Other.md", rowPath: "Folder", rowKind: "directory", rowBounds, clientX: 20, clientY: 20,
        treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
      });
      expect(result).toEqual({ type: "move", destination: "Folder/Other.md", folder: "Folder" });
    });

    it("moves a note to the workspace root on blank root drop", () => {
      const result = resolveDrop({
        activePath: "Folder/Active.md", rowPath: "", rowKind: undefined, rowBounds, clientX: 20, clientY: 20,
        treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
      });
      expect(result).toEqual({ type: "move", destination: "Active.md", folder: "" });
    });

    it("moves a note into a folder on blank drop inside that folder", () => {
      const result = resolveDrop({
        activePath: "Other.md", rowPath: "", rowKind: undefined, rowBounds, clientX: 20, clientY: 20,
        treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "Folder",
      });
      expect(result).toEqual({ type: "move", destination: "Folder/Other.md", folder: "Folder" });
    });

    it("returns none when dropping onto itself", () => {
      const result = resolveDrop({
        activePath: "notes/draft.md", rowPath: "notes/draft.md", rowKind: "file", rowBounds, clientX: 20, clientY: 20,
        treeBounds, sort: "name", entries, manualOrder: {}, blankFolder: "",
      });
      expect(result).toEqual({ type: "none" });
    });

    it("returns none when dropping a folder onto a descendant", () => {
      const result = resolveDrop({
        activePath: "projects", rowPath: "projects/archive", rowKind: "directory", rowBounds, clientX: 20, clientY: 20,
        treeBounds, sort: "name", entries: [{ name: "projects", path: "projects", kind: "directory", children: [{ name: "archive", path: "projects/archive", kind: "directory" }] }],
        manualOrder: {}, blankFolder: "",
      });
      expect(result).toEqual({ type: "none" });
    });
  });
});
