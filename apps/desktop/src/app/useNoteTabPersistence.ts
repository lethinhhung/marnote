import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { Entry, WorkspaceTree } from "../shared/domain/workspace";
import type { SavedTabs } from "./noteTabStorage";
import { findEntry, notePaths, persistTabs, readSaved } from "./noteTabStorage";

type DraftRecords = { values: Record<string, string>; originals: Record<string, string>; dirty: Set<string> };

type Props = {
  tree: WorkspaceTree | null;
  tabs: string[];
  setTabs: (update: (prev: string[]) => string[]) => void;
  path: string;
  noteContent: string | undefined;
  records: DraftRecords;
  revision: number;
  restore: (root: string, saved: SavedTabs, available: Set<string>) => void;
  recent: MutableRefObject<string[]>;
  lastActive: MutableRefObject<string>;
  select: (entry: Entry) => void;
};

/** Persists open tabs and drafts per workspace, restoring them on load.
 * Separates tab lifecycle coordination from tab switching and save logic. */
export function useNoteTabPersistence({ tree, tabs, setTabs, path, noteContent, records, revision, restore, recent, lastActive, select }: Props) {
  const rootPath = tree?.path || "";
  const [loadedRoot, setLoadedRoot] = useState("");
  const restoreRef = useRef(restore);
  const selectRef = useRef(select);
  restoreRef.current = restore;
  selectRef.current = select;

  useEffect(() => {
    if (!tree) return;
    const available = new Set(notePaths(tree.entries));
    const saved = readSaved(tree.path);
    const valid = saved.tabs.filter(tab => available.has(tab));
    restoreRef.current(tree.path, saved, available);
    recent.current = (saved.recent ?? []).filter(tab => valid.includes(tab));
    lastActive.current = saved.active || "";
    setTabs(() => valid);
    setLoadedRoot(tree.path);
    const active = available.has(saved.active) ? saved.active : recent.current.at(-1) || valid.at(-1);
    if (active) selectRef.current(findEntry(tree.entries, active)!);
  }, [rootPath, tree]);

  useEffect(() => {
    if (!tree || loadedRoot !== rootPath) return;
    const available = new Set(notePaths(tree.entries));
    setTabs(current => {
      const valid = current.filter(tab => available.has(tab));
      return valid.length === current.length ? current : valid;
    });
  }, [tree, loadedRoot, rootPath]);

  useEffect(() => {
    if (!path || !rootPath || loadedRoot !== rootPath) return;
    setTabs(current => current.includes(path) ? current : [...current, path]);
    recent.current = [...recent.current.filter(item => item !== path), path];
  }, [rootPath, path, loadedRoot]);

  useEffect(() => {
    if (!rootPath || loadedRoot !== rootPath) return;
    if (path && records.values[path] === noteContent) records.dirty.delete(path);
    persistTabs(rootPath, tabs, path || lastActive.current, records.values, records.originals, records.dirty, recent.current);
  }, [rootPath, loadedRoot, tabs, path, noteContent, records, lastActive, recent, revision]);
}
