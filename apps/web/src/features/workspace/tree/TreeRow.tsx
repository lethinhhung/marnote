import type { PointerEvent } from "react";
import { ChevronDown, ChevronRight, File, FileText, Folder, FolderOpen, Star } from "lucide-react";
import type { Entry } from "../workspaceTypes";
import type { TreeEdit } from "./FileTree";
import { TreeEditor } from "./TreeEditor";
import { TreeRowTags } from "./TreeRowTags";
import { TreeRowTimestamps } from "./TreeRowTimestamps";

type Props = {
  entry: Entry;
  selected: string;
  selectedFolder: string;
  focus: "note" | "folder" | "none";
  dragging: string;
  dropTarget: string;
  focusPath: string;
  expanded: Set<string>;
  onExpanded: (update: (current: Set<string>) => Set<string>) => void;
  depth: number;
  onStart: (path: string, event: PointerEvent<HTMLButtonElement>) => void;
  onClick: (entry: Entry) => void;
  onEntryContext: (path: string, kind: "note" | "folder" | "root", x: number, y: number) => void;
  edit: TreeEdit | null;
  onEditSubmit: (name: string) => void;
  onEditCancel: () => void;
  tagColors: Record<string, string>;
};

export function TreeRow({
  entry,
  selected,
  selectedFolder,
  focus,
  dragging,
  dropTarget,
  focusPath,
  expanded,
  onExpanded,
  depth,
  onStart,
  onClick,
  onEntryContext,
  edit,
  onEditSubmit,
  onEditCancel,
  tagColors,
}: Props) {
  const folder = entry.kind === "directory";
  const isExpanded = expanded.has(entry.path);
  const selectedClass = folder
    ? focus === "folder" && selectedFolder === entry.path ? "selected-folder" : ""
    : focus === "note" && selected === entry.path ? "selected" : "";
  const openContext = (x: number, y: number) => onEntryContext(entry.path, folder ? "folder" : "note", x, y);
  const folderCreated = folder ? entry.metadata?.createdMs : undefined;
  const folderUpdated = folder ? entry.metadata?.updatedMs : undefined;
  const title = [entry.path, folderCreated && `Created ${folderCreated}`, folderUpdated && `Updated ${folderUpdated}`].filter(Boolean).join("\n");

  return (
    <li>
      {edit?.path === entry.path ? (
        <TreeEditor kind={folder ? "folder" : "note"} value={edit.value} depth={depth} onSubmit={onEditSubmit} onCancel={onEditCancel} />
      ) : (
        <button
          data-kind={entry.kind}
          data-path={entry.path}
          aria-label={entry.name}
          className={`tree-item ${selectedClass} ${dragging === entry.path ? "dragging" : ""} ${dropTarget === entry.path ? "drop-target" : ""} ${focusPath === entry.path ? "focus-pulse" : ""}`}
          style={{ paddingLeft: 6 }}
          onPointerDown={event => { if (event.button !== 0) { event.preventDefault(); return; } onStart(entry.path, event); }}
          onContextMenu={event => { event.preventDefault(); event.stopPropagation(); openContext(event.clientX, event.clientY); }}
          onKeyDown={event => { if (event.currentTarget !== event.target) return; if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) { event.preventDefault(); const bounds = event.currentTarget.getBoundingClientRect(); openContext(bounds.left, bounds.bottom); } }}
          onClick={() => { if (folder) onExpanded(current => { const next = new Set(current); if (next.has(entry.path)) next.delete(entry.path); else next.add(entry.path); return next; }); onClick(entry); }}
          title={title}
        >
          {folder ? (isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />) : <span className="tree-indent" />}
          {entry.metadata?.icon ? <span className="tree-icon-emoji" style={{ fontSize: 14 }}>{entry.metadata.icon}</span> : folder ? (isExpanded ? <FolderOpen size={14} /> : <Folder size={14} />) : entry.isEmpty ? <File size={14} /> : <FileText size={14} />}
          <span className="tree-item-name">{entry.name}</span>
          {entry.metadata?.tags?.length && <TreeRowTags tags={entry.metadata.tags} tagColors={tagColors} />}
          {folder && <TreeRowTimestamps createdMs={folderCreated} updatedMs={folderUpdated} />}
          {entry.metadata?.favorite && <Star size={12} fill="currentColor" className="tree-favorite" data-testid="tree-favorite" />}
        </button>
      )}
      {folder && isExpanded && (!!entry.children?.length || edit?.path === `${entry.path}/`) && (
        <ul className="tree-children">
          {entry.children?.map(child => (
            <TreeRow key={child.path} entry={child} selected={selected} selectedFolder={selectedFolder} focus={focus} dragging={dragging} dropTarget={dropTarget} focusPath={focusPath} expanded={expanded} onExpanded={onExpanded} depth={depth + 1} onStart={onStart} onClick={onClick} onEntryContext={onEntryContext} edit={edit} onEditSubmit={onEditSubmit} onEditCancel={onEditCancel} tagColors={tagColors} />
          ))}
          {edit?.path === `${entry.path}/` && <li><TreeEditor kind={edit.kind === "note" ? "note" : "folder"} value={edit.value} depth={depth + 1} onSubmit={onEditSubmit} onCancel={onEditCancel} /></li>}
        </ul>
      )}
    </li>
  );
}
