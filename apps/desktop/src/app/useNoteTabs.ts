import { useCallback, useEffect, useRef, useState } from "react";
import type { Entry, WorkspaceTree } from "../shared/domain/workspace";
import { findEntry, notePaths, persistTabs, readSaved } from "./noteTabStorage";
import { resolveDrafts } from "./resolveDrafts";
import { useAutosave } from "./useAutosave";
import { useNoteDrafts } from "./useNoteDrafts";

type Note = { path: string; content: string } | null;
type Props = {
  tree: WorkspaceTree | null;
  note: Note;
  save: (path: string, draft: string, original: string) => Promise<boolean>;
  select: (entry: Entry) => void;
  clear: () => void;
  manual: boolean;
  askUnsaved: (names: string[], onAction: (name: string, action: "save" | "discard") => Promise<boolean>) => Promise<boolean>;
};

export function useNoteTabs({ tree, note, save, select, clear, manual, askUnsaved }: Props) {
  const [tabs, setTabs] = useState<string[]>([]);
  const [loadedRoot, setLoadedRoot] = useState("");
  const recent = useRef<string[]>([]);
  const lastActive = useRef("");
  const path = note?.path || "";
  const rootPath = tree?.path || "";
  const drafts = useNoteDrafts(rootPath, note);
  const { draft, records } = drafts;

  useEffect(() => {
    if (!tree) return;
    const available = new Set(notePaths(tree.entries));
    const saved = readSaved(tree.path);
    const valid = saved.tabs.filter(tab => available.has(tab));
    drafts.restore(tree.path, saved, available);
    recent.current = (saved.recent ?? []).filter(tab => valid.includes(tab));
    lastActive.current = saved.active || "";
    setTabs(valid);
    setLoadedRoot(tree.path);
    const active = available.has(saved.active) ? saved.active : recent.current.at(-1) || valid.at(-1);
    if (active) select(findEntry(tree.entries, active)!);
  }, [rootPath]);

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
    if (note && records.values[path] === note.content) records.dirty.delete(path);
    persistTabs(rootPath, tabs, path || lastActive.current, records.values, records.originals, records.dirty, recent.current);
  }, [rootPath, loadedRoot, tabs, path, note?.content, drafts.revision]);

  const writeDraft = async (target: string, value: string, expected: string) => {
    if (!records.dirty.has(target) || records.values[target] !== value) return true;
    if (records.originals[target] !== undefined && records.originals[target] !== expected) return false;
    if (!await save(target, value, expected)) return false;
    if (drafts.current.current === records) {
      records.originals[target] = value;
      if (records.values[target] === value) records.dirty.delete(target);
      else records.dirty.add(target);
      drafts.refresh();
    }
    return true;
  };
  const { status, saveNow } = useAutosave({
    path, draft, noteContent: note?.content, originalContent: drafts.dirty ? (drafts.expected ?? note?.content ?? null) : undefined,
    save: writeDraft, enabled: !manual,
  });

  const saveCurrent = useCallback(async (only?: string) => {
    const pending = only ? (records.dirty.has(only) ? [only] : []) : [...records.dirty];
    if (!pending.length) return true;
    const savePending = (target: string, value: string, expected: string) => target === path ? saveNow() : writeDraft(target, value, expected);
    const resolve = async (name: string, action: "save" | "discard") => {
      const resolved = await resolveDrafts({ paths: [name], actions: { [name]: action }, treePath: rootPath, tabs, active: path, drafts: records.values, originals: records.originals, dirty: records.dirty, recent: recent.current, save: savePending, setDraft: drafts.refresh });
      if (action === "discard" && records.originals[name] === undefined) drafts.refresh();
      return resolved;
    };
    if (manual) return askUnsaved(pending, resolve);
    for (const item of pending) if (!await resolve(item, "save")) return false;
    return true;
  }, [path, manual, askUnsaved, save, saveNow, rootPath, tabs, records]);
  const selectTab = useCallback(async (target: string) => {
    const entry = findEntry(tree?.entries, target);
    if (!entry || entry.kind !== "file") return;
    if (!manual && path && !await saveCurrent(path)) return;
    recent.current = [...recent.current.filter(item => item !== target), target];
    lastActive.current = target;
    select(entry);
  }, [tree, saveCurrent, manual, path, select]);
  const closeTabs = useCallback(async (targets: string[], discard = false) => {
    if (!discard && !await saveCurrent()) return;
    const closing = new Set(targets);
    if (discard) for (const target of closing) { delete records.values[target]; delete records.originals[target]; records.dirty.delete(target); }
    const remaining = tabs.filter(tab => !closing.has(tab));
    setTabs(remaining);
    recent.current = recent.current.filter(tab => remaining.includes(tab));
    if (closing.has(path)) {
      const next = [...recent.current].reverse().find(tab => remaining.includes(tab));
      if (next) {
        lastActive.current = next;
        const entry = findEntry(tree?.entries, next);
        if (entry) { recent.current = [...recent.current.filter(item => item !== next), next]; select(entry); }
      } else { lastActive.current = ""; clear(); }
    }
  }, [path, saveCurrent, tabs, select, tree, clear, records]);
  const reorder = (from: string, to: string) => setTabs(current => { const next = [...current]; const source = next.indexOf(from); const target = next.indexOf(to); if (source < 0 || target < 0) return current; next.splice(target, 0, ...next.splice(source, 1)); return next; });
  return { tabs, draft, status, saveNow, dirty: drafts.dirty, expected: drafts.expected, acceptExternal: drafts.acceptExternal, selectTab, closeTab: (target: string) => closeTabs([target]), closeUnavailableTab: (target: string) => closeTabs([target], true), closeOthers: (target: string) => closeTabs(tabs.filter(tab => tab !== target)), closeAll: () => closeTabs(tabs), saveCurrent, updateDraft: drafts.updateDraft, reorder, create: async () => { if (await saveCurrent()) document.dispatchEvent(new CustomEvent("marnote-create-note")); } };
}
