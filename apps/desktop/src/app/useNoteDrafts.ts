import { useEffect, useReducer, useRef } from "react";
import type { SavedTabs } from "./noteTabStorage";

type Note = { path: string; content: string } | null;
type Drafts = { values: Record<string, string>; originals: Record<string, string>; dirty: Set<string> };

export function useNoteDrafts(rootPath: string, note: Note) {
  const [revision, refresh] = useReducer((value: number) => value + 1, 0);
  const current = useRef<Drafts>({ values: {}, originals: {}, dirty: new Set() });
  const workspace = useRef("");
  const path = note?.path ?? "";
  const records = current.current;
  const dirty = workspace.current === rootPath && records.dirty.has(path) && records.values[path] !== note?.content;
  const draft = dirty ? records.values[path] : note?.content ?? "";

  useEffect(() => {
    if (!note || workspace.current !== rootPath) return;
    if (records.values[path] && records.originals[path] === undefined) {
      records.originals[path] = note.content;
      refresh();
    }
  }, [note?.path, note?.content, rootPath]);

  const restore = (root: string, saved: SavedTabs, available: Set<string>) => {
    const values: Record<string, string> = {};
    const originals: Record<string, string> = {};
    const dirty = new Set<string>();
    const candidates = saved.dirty ?? Object.keys(saved.originals ?? {});
    for (const target of candidates) {
      const value = saved.drafts[target];
      const original = saved.originals?.[target];
      if (!available.has(target) || typeof value !== "string" || value === original) continue;
      if (typeof original === "string") originals[target] = original;
      values[target] = value;
      dirty.add(target);
    }
    current.current = { values, originals, dirty };
    workspace.current = root;
  };

  const updateDraft = (value: string) => {
    if (!note || workspace.current !== rootPath) return;
    const records = current.current;
    if (!records.dirty.has(path) || records.originals[path] === undefined) {
      records.originals[path] = note.content;
    }
    records.values[path] = value;
    if (value === note.content) records.dirty.delete(path);
    else records.dirty.add(path);
    refresh();
  };

  const acceptExternal = (content: string, keepDraft: boolean) => {
    records.originals[path] = content;
    if (!keepDraft || records.values[path] === content) {
      records.values[path] = content;
      records.dirty.delete(path);
    }
    refresh();
  };

  return { current, records, revision, refresh, restore, draft, dirty, expected: records.originals[path], updateDraft, acceptExternal };
}
