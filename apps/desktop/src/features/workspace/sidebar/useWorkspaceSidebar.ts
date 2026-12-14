import { useEffect, useRef, useState } from "react";
import type { Entry, WorkspaceTree } from "../workspaceTypes";
import type { TreeEdit } from "../tree/FileTree";
import type { ExplorerSort } from "../sortEntries";
import type { TrashItem, UpdateEntryMetadataInput } from "../../../platform/workspace";
import { isDesktop, openWorkspaceFolder } from "../../../platform/dialog";
import { uniqueCreatePath } from "../uniqueCreatePath";
import { useSearchExplorerActions } from "./useSearchExplorerActions";

export type Props = {
  tree: WorkspaceTree | null;
  selected: string;
  recent: string[];
  width: number;
  collapsed: boolean;
  peekOpen: boolean;
  trash: TrashItem[];
  onListTrash: () => void;
  onRestoreTrash: (id: string) => void;
  onEmptyTrash: () => void;
  onDefault: () => void;
  onOpen: (path: string) => void;
  onRefresh?: () => void;
  onSelect: (e: Entry) => void;
  onTargetChange?: (path: string, kind: "note" | "folder") => void;
  onCreate: (p: string) => void;
  onCreateFolder: (p: string) => void;
  onRename: (p: string, n: string) => void;
  onDelete: (p: string) => void;
  onMove: (source: string, destination: string) => Promise<boolean>;
  onReorder: (parent: string, paths: string[]) => Promise<boolean>;
  onUpdateMetadata?: (path: string, metadata: UpdateEntryMetadataInput) => void;
};

export function useWorkspaceSidebar(props: Props) {
  const { tree } = props;
  const sidebarRef = useRef<HTMLElement>(null);
  const [browseError, setBrowseError] = useState("");
  const [edit, setEdit] = useState<TreeEdit | null>(null);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [folderMenu, setFolderMenu] = useState<{ path: string; kind: "note" | "folder" | "root"; x: number; y: number } | null>(null);
  const [movePath, setMovePath] = useState("");
  const [trashOpen, setTrashOpen] = useState(false);
  const [treeFocus, setTreeFocus] = useState<"note" | "folder" | "none">("note");
  const [hideFoldersWithoutNotes, setHideFoldersWithoutNotes] = useState(false);
  const [sort, setSort] = useState<ExplorerSort>("name");
  useEffect(() => { setTreeFocus("note"); props.onTargetChange?.(props.selected, "note"); }, [props.selected]);
  useEffect(() => { const restoreNote = () => { setTreeFocus("note"); props.onTargetChange?.(props.selected, "note"); }; document.addEventListener("marnote-focus-note", restoreNote); return () => document.removeEventListener("marnote-focus-note", restoreNote); }, [props.selected]);
  useEffect(() => { if (!folderMenu) return; const trigger = document.querySelector<HTMLButtonElement>(`.tree-item[data-path="${CSS.escape(folderMenu.path)}"]`); document.querySelector<HTMLButtonElement>(".folder-context-menu button")?.focus(); const close = (event: PointerEvent) => { if ((event.target as HTMLElement).closest?.(".emoji-picker-popover")) return; setFolderMenu(null); }; const key = (event: KeyboardEvent) => { if (event.key === "Escape") { setFolderMenu(null); trigger?.focus(); } }; document.addEventListener("pointerdown", close); document.addEventListener("keydown", key); return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); }; }, [folderMenu]);
  const selectFolder = (path: string) => { setSelectedFolder(path); setTreeFocus("folder"); props.onTargetChange?.(path, "folder"); };
  const clearTreeFocus = () => { setTreeFocus("none"); props.onTargetChange?.("", "folder"); };
  useEffect(() => { const navigate = (event: Event) => { const path = (event as CustomEvent<string>).detail; if (typeof path === "string") selectFolder(path); }; document.addEventListener("marnote-navigate-folder", navigate); return () => document.removeEventListener("marnote-navigate-folder", navigate); }, []);
  const selectNote = (entry: Entry) => { setTreeFocus("note"); props.onTargetChange?.(entry.path, "note"); props.onSelect(entry); };
  const menuEntry = (entries: Entry[], path: string): Entry | undefined => {
    for (const entry of entries) {
      if (entry.path === path) return entry;
      const child = entry.children && menuEntry(entry.children, path);
      if (child) return child;
    }
  };
  const updateMenuMetadata = (metadata: UpdateEntryMetadataInput) => {
    if (!folderMenu || !props.onUpdateMetadata) return;
    props.onUpdateMetadata(folderMenu.path, metadata);
    setFolderMenu(null);
  };
  const folderFocused = treeFocus === "folder" && !!selectedFolder;
  const actionPath = folderFocused ? selectedFolder : props.selected;
  const actionLabel = folderFocused ? "folder" : "note";
  const noteParent = folderFocused ? selectedFolder : props.selected.split("/").slice(0, -1).join("/");
  const browse = async () => {
    setBrowseError("");
    if (!isDesktop()) {
      setBrowseError("Folder browsing works in the Marnote desktop app. Start it with pnpm --filter @marnote/desktop desktop:dev.");
      return;
    }
    try {
      const path = await openWorkspaceFolder({ defaultPath: tree?.path, title: "Open workspace folder" });
      if (typeof path === "string") props.onOpen(path);
    } catch (error) {
      setBrowseError(`Could not open folder picker: ${String(error)}`);
    }
  };
  const beginCreate = (kind: "note" | "folder", parent = selectedFolder) => setEdit({ kind, path: parent ? `${parent}/` : "", value: kind === "note" ? "Untitled" : "New folder" });
  const beginCreateNote = () => beginCreate("note", noteParent);
  useEffect(() => {
    const createNote = () => setEdit({ kind: "note", path: noteParent ? `${noteParent}/` : "", value: "Untitled" });
    document.addEventListener("marnote-create-note", createNote);
    return () => document.removeEventListener("marnote-create-note", createNote);
  }, [noteParent]);
  const beginRename = (path = actionPath, folder = folderFocused) => { if (path) setEdit({ kind: folder ? "rename-folder" : "rename-note", path, value: path.split("/").pop() || path }); };
  useSearchExplorerActions({ setEdit, setSelectedFolder, setTreeFocus, setHideFolders: setHideFoldersWithoutNotes, selected: props.selected, selectedFolder, onDelete: props.onDelete, onTargetChange: props.onTargetChange });
  const saveEdit = (name: string) => {
    if (!edit) return;
    if (edit.kind.startsWith("rename")) {
      const parent = edit.path.split("/").slice(0, -1).join("/");
      const next = [parent, name].filter(Boolean).join("/");
      props.onRename(edit.path, edit.kind === "rename-note" && !next.toLowerCase().endsWith(".md") ? `${next}.md` : next);
    } else {
      const path = [edit.path.replace(/\/$/, ""), name].filter(Boolean).join("/");
      if (edit.kind === "note") props.onCreate(uniqueCreatePath(tree?.entries ?? [], path.toLowerCase().endsWith(".md") ? path : `${path}.md`));
      else props.onCreateFolder(uniqueCreatePath(tree?.entries ?? [], path));
    }
    setEdit(null);
  };
  const hidden = props.collapsed && !props.peekOpen;
  useEffect(() => { sidebarRef.current?.toggleAttribute("inert", hidden); }, [hidden]);
  useEffect(() => { if (hidden) { setTrashOpen(false); setMovePath(""); } }, [hidden]);
  return { sidebarRef, browseError, edit, selectedFolder, folderMenu, movePath, trashOpen, treeFocus, hideFoldersWithoutNotes, sort, hidden, setEdit, setSelectedFolder, setTreeFocus, setFolderMenu, setMovePath, setTrashOpen, setHideFoldersWithoutNotes, setSort, selectFolder, clearTreeFocus, selectNote, menuEntry, updateMenuMetadata, folderFocused, actionPath, actionLabel, noteParent, browse, beginCreate, beginCreateNote, beginRename, saveEdit };
}
