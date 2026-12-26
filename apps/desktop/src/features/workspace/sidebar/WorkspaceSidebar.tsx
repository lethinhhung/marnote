import { File, FilePlus, FileText, Folder, FolderOpen, FolderPlus, Home, Pencil, Trash2, Eye, EyeOff, Tag, Star, ChevronsUpDown, RefreshCw } from "lucide-react";
import { isDesktop } from "../../../platform/dialog";
import { EmojiPicker } from "../../../shared/ui/EmojiPicker";
import { requestTagEdit } from "../../../shared/ui/tagEditRequest";
import { FileTree } from "../tree/FileTree";
import { MoveEntryDialog } from "./MoveEntryDialog";
import { TrashDialog, WorkspaceMcpSetup } from "./WorkspaceSidebarDialogs";
import type { ExplorerSort } from "../sortEntries";
import "../../../shared/theme/sidebar-reference.css";
import { useWorkspaceSidebar, type Props } from "./useWorkspaceSidebar";
import { findEntry } from "../../../app/noteTabStorage";

export function WorkspaceSidebar(props: Props) {
  const { tree } = props;
  const {
    sidebarRef, browseError, edit, selectedFolder, folderMenu, movePath, trashOpen,
    treeFocus, hideFoldersWithoutNotes, sort, hidden,
    setEdit, setSelectedFolder, setTreeFocus, setFolderMenu, setMovePath, setTrashOpen,
    setHideFoldersWithoutNotes, setSort,
    selectFolder, clearTreeFocus, selectNote, updateMenuMetadata,
    folderFocused, actionPath, actionLabel,
    browse, beginCreate, beginCreateNote, beginRename, saveEdit,
  } = useWorkspaceSidebar(props);
  return <aside ref={sidebarRef} id="workspace-explorer" className={`sidebar${props.peekOpen ? " explorer-peek" : ""}`} aria-label="Explorer" aria-hidden={hidden} style={hidden ? { width: 0, flexBasis: 0, padding: 0, borderWidth: 0 } : { width: props.width, flexBasis: props.width, ["--explorer-width" as string]: `${props.width}px` }}>
    <div className="sidebar-content">
    <button className="default-workspace" type="button" onClick={props.onDefault}><Home size={16} /> <span>My Notes</span></button>
    <div className="sidebar-workspaces">{props.recent.length > 0 && <label className="recent-workspaces"><span>Recent Workspaces</span><span className="recent-workspace-select"><select aria-label="Switch workspace" value={tree?.path || ""} onChange={event => event.target.value && props.onOpen(event.target.value)}>{tree && <option value={tree.path}>{tree.name}</option>}{props.recent.filter(path => path !== tree?.path).map(path => <option key={path} value={path}>{path.split(/[\\/]/).filter(Boolean).pop()}</option>)}</select><ChevronsUpDown size={14} aria-hidden="true" /></span></label>}
    <div className="workspace-open">
      <button className="open-workspace" type="button" onClick={() => void browse()}><FolderOpen size={14} /> Open workspace...</button>
      {isDesktop() && <WorkspaceMcpSetup workspacePath={tree?.path} />}
      <button className="open-workspace" type="button" disabled={!tree} onClick={() => setTrashOpen(true)}><Trash2 size={14} /> Workspace trash</button>
      {browseError && <p className="sidebar-error" role="alert">{browseError}</p>}
    </div></div>
    {tree && <section className="sidebar-tree-section"><div className="sidebar-heading"><span>{tree.name}</span><div>{isDesktop() && <button className="explorer-refresh" type="button" title="Refresh workspace" aria-label="Refresh workspace" onClick={props.onRefresh}><RefreshCw size={15} /></button>}<select className="explorer-sort" aria-label="Sort Explorer" value={sort} onChange={event => setSort(event.target.value as ExplorerSort)}><option value="name">Name</option><option value="modified">Recently modified</option><option value="manual">Manual order</option></select><button type="button" title={hideFoldersWithoutNotes ? "Show folders without notes" : "Hide folders without notes"} aria-label={hideFoldersWithoutNotes ? "Show folders without notes" : "Hide folders without notes"} aria-pressed={hideFoldersWithoutNotes} onClick={() => setHideFoldersWithoutNotes(value => !value)}>{hideFoldersWithoutNotes ? <EyeOff size={15} /> : <Eye size={15} />}</button><button title="New Markdown note" aria-label="New Markdown note" onClick={beginCreateNote}><FilePlus size={15} /></button><button title="New folder" aria-label="New folder" onClick={() => beginCreate("folder")}><FolderPlus size={15} /></button><button title={`Rename / move selected ${actionLabel}`} aria-label={`Rename / move selected ${actionLabel}`} onClick={() => beginRename()} disabled={!actionPath}><Pencil size={14} /></button><button title={`Move selected ${actionLabel} to trash`} aria-label={`Move selected ${actionLabel} to trash`} onClick={() => { if (!actionPath) return; const item = folderFocused ? "folder and all its contents" : "note"; if (window.confirm(`Move this ${item} to the workspace trash?`)) { props.onDelete(actionPath); if (folderFocused) { setSelectedFolder(""); setTreeFocus("note"); } }} } disabled={!actionPath}><Trash2 size={14} /></button></div></div>
      <FileTree entries={tree.entries} manualOrder={tree.manualOrder ?? {}} sort={sort} tagColors={tree.tags} selected={props.selected} selectedFolder={selectedFolder} focus={treeFocus} hideFoldersWithoutNotes={hideFoldersWithoutNotes} edit={edit} onEditSubmit={saveEdit} onEditCancel={() => setEdit(null)} onOpen={selectNote} onFolderSelect={selectFolder} onClearFocus={clearTreeFocus} onEntryContext={(path, kind, x, y) => { if (kind === "folder") selectFolder(path); if (kind === "note") { setTreeFocus("note"); props.onTargetChange?.(path, "note"); } setFolderMenu({ path, kind, x: Math.max(8, Math.min(x, window.innerWidth - 200)), y: Math.max(8, Math.min(y, window.innerHeight - 180)) }); }} onMove={props.onMove} onReorder={props.onReorder} />
      {folderMenu && <div className="folder-context-menu" role="menu" style={{ left: folderMenu.x, top: folderMenu.y }} onPointerDown={event => event.stopPropagation()}>
        {folderMenu.kind !== "root" && props.onUpdateMetadata && <>
          <button role="menuitem" onClick={() => { const entry = findEntry(tree?.entries ?? [], folderMenu.path); const value = window.prompt("Tags (comma separated)", entry?.metadata?.tags?.join(", ") ?? ""); if (value !== null) updateMenuMetadata({ tags: value.split(",").map(tag => tag.trim()).filter(Boolean) }); }}><Tag size={14} />Assign tags</button>
          {(findEntry(tree?.entries ?? [], folderMenu.path)?.metadata?.tags ?? []).map(tag => <button key={tag} role="menuitem" onClick={() => { setFolderMenu(null); requestTagEdit(tag); }}><Pencil size={14} />Edit #{tag}</button>)}
          <span className="folder-emoji-action" onClick={event => { if ((event.target as HTMLElement).closest(".emoji-picker")) return; (event.currentTarget.querySelector(".emoji-picker > button") as HTMLButtonElement | null)?.click(); }}><EmojiPicker value={findEntry(tree?.entries ?? [], folderMenu.path)?.metadata?.icon} label={`Choose ${folderMenu.kind} emoji`} fallback={folderMenu.kind === "folder" ? <Folder size={14} /> : findEntry(tree?.entries ?? [], folderMenu.path)?.isEmpty ? <File size={14} /> : <FileText size={14} />} onChange={icon => updateMenuMetadata({ icon })} />Choose emoji icon</span>
          <button role="menuitem" onClick={() => { const entry = findEntry(tree?.entries ?? [], folderMenu.path); updateMenuMetadata({ favorite: !entry?.metadata?.favorite }); }}><Star size={14} />{findEntry(tree?.entries ?? [], folderMenu.path)?.metadata?.favorite ? "Remove favorite" : "Add favorite"}</button>
        </>}
        {folderMenu.kind !== "note" && <><button role="menuitem" onClick={() => { setSelectedFolder(folderMenu.path); setTreeFocus(folderMenu.path ? "folder" : "note"); beginCreate("note", folderMenu.path); setFolderMenu(null); }}><FilePlus size={15} />New note{folderMenu.path ? " here" : ""}</button>
        <button role="menuitem" onClick={() => { setSelectedFolder(folderMenu.path); setTreeFocus(folderMenu.path ? "folder" : "note"); beginCreate("folder", folderMenu.path); setFolderMenu(null); }}><FolderPlus size={15} />{folderMenu.path ? "New subfolder" : "New folder"}</button></>}
        {folderMenu.kind === "folder" && <button role="menuitem" onClick={() => { setSelectedFolder(folderMenu.path); setTreeFocus("folder"); beginRename(folderMenu.path, true); setFolderMenu(null); }}><Pencil size={14} />Rename</button>}
        {folderMenu.kind === "note" && <button role="menuitem" onClick={() => { setTreeFocus("note"); beginRename(folderMenu.path, false); setFolderMenu(null); }}><Pencil size={14} />Rename</button>}
        {folderMenu.kind !== "root" && <button role="menuitem" onClick={() => { setMovePath(folderMenu.path); setFolderMenu(null); }}><FolderPlus size={14} />Move to folder…</button>}
        {folderMenu.kind !== "root" && <button role="menuitem" className="danger" onClick={() => { const path = folderMenu.path; const kind = folderMenu.kind; setFolderMenu(null); const item = kind === "folder" ? "folder and all its contents" : "note"; if (window.confirm(`Move this ${item} to the workspace trash?`)) { props.onDelete(path); if (kind === "folder" && (selectedFolder === path || selectedFolder.startsWith(`${path}/`))) { setSelectedFolder(""); setTreeFocus("note"); } } }}><Trash2 size={14} />Move to trash</button>}
      </div>}</section>}
    {!tree && <p className="sidebar-empty">Your notes and folders will appear here.</p>}
    {movePath && tree && <MoveEntryDialog entries={tree.entries} path={movePath} folder={findEntry(tree.entries, movePath)?.kind === "directory"} onMove={props.onMove} onClose={() => setMovePath("")} />}
    {trashOpen && <TrashDialog items={props.trash} load={props.onListTrash} restore={props.onRestoreTrash} empty={props.onEmptyTrash} close={() => setTrashOpen(false)} />}
    </div>
  </aside>;
}
