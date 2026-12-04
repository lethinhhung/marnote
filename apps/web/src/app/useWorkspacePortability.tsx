import { useState } from "react";
import { AlertTriangle, Download, FileText, Upload } from "lucide-react";
import type { useWorkspace } from "../features/workspace/state/useWorkspace";
import { downloadNoteAsMarkdown } from "../platform/workspace";

type Workspace = Pick<ReturnType<typeof useWorkspace>, "tree" | "error" | "setError" | "exportWorkspace" | "importWorkspace">;

export function useWorkspacePortability(workspace: Workspace, path: string) {
  const [importPending, setImportPending] = useState<File | null>(null);
  const handleExport = async () => {
    try {
      const blob = await workspace.exportWorkspace();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `marnote-workspace-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      workspace.setError(String(e));
    }
  };
  const handleDownloadNote = async () => {
    if (!path) {
      workspace.setError("Select a note to download.");
      return;
    }
    try {
      const result = await downloadNoteAsMarkdown(workspace.tree?.path || "", path);
      const url = URL.createObjectURL(new Blob([result.content], { type: "text/markdown;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = result.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      workspace.setError(String(e));
    }
  };
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setImportPending(file);
  };

  const handleConfirmImport = async () => {
    const file = importPending;
    if (!file) return;
    setImportPending(null);
    try {
      await workspace.importWorkspace(file);
    } catch (e) {
      workspace.setError(String(e));
    }
  };

  const handleCancelImport = () => {
    setImportPending(null);
  };
  const actions = (
    <>
      <button className="header-copy" type="button" onClick={() => void handleDownloadNote()} disabled={!path} title={path ? "Download note as Markdown" : "Select a note to download"} aria-label="Download note as Markdown"><FileText size={14} /><span>Download</span></button>
      <button className="header-copy" type="button" onClick={handleExport} title="Export workspace" aria-label="Export workspace"><Download size={14} /><span>Export</span></button>
      <label className="header-copy header-import" role="button" tabIndex={0} title="Import workspace" aria-label="Import workspace" onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.currentTarget.querySelector("input")?.click(); } }}><Upload size={14} /><span>Import</span><input type="file" accept=".zip" onChange={handleImport} style={{ display: "none" }} onClick={e => e.stopPropagation()} /></label>
    </>
  );

  const importDialog = importPending && (
    <div className="move-dialog-backdrop" role="presentation" onClick={handleCancelImport}>
      <section className="move-dialog" role="alertdialog" aria-modal="true" aria-labelledby="import-title" aria-describedby="import-description" onClick={e => e.stopPropagation()} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); handleCancelImport(); } }}>
        <h2 id="import-title"><AlertTriangle size={20} className="import-warning-icon" /> Import workspace</h2>
        <p id="import-description">This will replace all notes, folders, tags, favorites, and ordering in the current workspace. This action cannot be undone.</p>
        {workspace.error && <p className="unsaved-error" role="alert">{workspace.error}</p>}
        <footer>
          <button type="button" onClick={handleCancelImport}>Cancel</button>
          <button type="button" className="primary" onClick={handleConfirmImport}>Replace workspace</button>
        </footer>
      </section>
    </div>
  );
  return { actions, importDialog };
}
