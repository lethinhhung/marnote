import { useState, type PointerEvent } from "react";
import { Check, Copy, Eye, Moon, Search, Sun, PanelLeft } from "lucide-react";
import { startWindowDrag } from "../../platform/window";
import type { Entry, WorkspaceTree } from "../domain/workspace";
import { SearchPalette } from "./SearchPalette";
import type { CopyNoteValue, SearchTargetAction } from "./searchActions";
import { LinkedMentionsToggle } from "./LinkedMentionsToggle";
import { HeaderLocation } from "./HeaderLocation";
import { useHeaderSearch } from "./useHeaderSearch";
import "./header-bar.css";

type Props = { tree: WorkspaceTree | null; path: string; content: string; theme: string; source: boolean; explorerCollapsed: boolean; toggleTheme: () => void; onToggleExplorer: () => void; onToggleSource: () => void; onSelect: (entry: Entry) => void; onCreate: (title: string) => void; onCapture: () => void; onCopy: (value: CopyNoteValue) => void; onQuickAction: (entry: Entry, action: SearchTargetAction, content?: string) => boolean | void; extraActions?: React.ReactNode };

export function HeaderBar({ tree, path, content, theme, source, explorerCollapsed, toggleTheme, onToggleExplorer, onToggleSource, onSelect, onCreate, onCapture, onCopy, onQuickAction, extraActions }: Props) {
  const [copied, setCopied] = useState(false);
  const { searchOpen, openSearch, closeSearch } = useHeaderSearch(onToggleExplorer);

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const dragWindow = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest(".global-search, button, .header-path-menu")) return;
    startWindowDrag();
  };


  return (
    <>
      <header
        className={navigator.platform.includes("Mac") ? "topbar mac-titlebar" : "topbar"}
        onPointerDown={dragWindow}
      >
        <button
          className="header-explorer-toggle"
          type="button"
          onClick={onToggleExplorer}
          aria-label={explorerCollapsed ? "Expand Explorer" : "Use compact Explorer"}
          aria-controls="workspace-explorer"
          aria-expanded={!explorerCollapsed}
          title={`${explorerCollapsed ? "Expand" : "Compact"} Explorer (Cmd+Shift+B / Ctrl+Shift+B)`}
        >
          <PanelLeft size={15} />
        </button>

        <HeaderLocation tree={tree} path={path} onCopy={onCopy} />

        <button
          className="global-search"
          type="button"
          onClick={openSearch}
          aria-label="Search workspace"
        >
          <Search size={14} />
          <span>Search notes and actions…</span>
          <kbd>Cmd+K</kbd>
        </button>

        <button
          className="header-copy"
          type="button"
          onClick={() => void copyMarkdown()}
          disabled={!path}
          aria-label={copied ? "Markdown copied" : "Copy note as Markdown"}
          title={copied ? "Copied" : "Copy note as Markdown"}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>Copy MD</span>
        </button>

        <button
          className={source ? "header-markdown active" : "header-markdown"}
          type="button"
          onClick={onToggleSource}
          disabled={!path}
          title={path ? "Toggle Markdown source view" : "Open a note to view Markdown"}
          aria-pressed={source}
          aria-label="Toggle Markdown source view"
        >
          <Eye size={14} />
          <span>Markdown</span>
        </button>

        {path && <LinkedMentionsToggle />}
        <button
          className="theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        {extraActions}
      </header>

      {searchOpen && (
        <SearchPalette
          tree={tree}
          currentPath={path}
          currentContent={content}
          onSelect={onSelect}
          onCreate={onCreate}
          onCapture={onCapture}
          onCopy={onCopy}
          onQuickAction={onQuickAction}
          onClose={closeSearch}
        />
      )}
    </>
  );
}
