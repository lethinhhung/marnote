import { useCallback, useEffect, useRef, useState } from "react";

export interface AutosaveOptions {
  path: string;
  draft: string;
  noteContent: string | undefined;
  originalContent?: string | null;
  enabled?: boolean;
  save: (path: string, draft: string, originalContent: string) => Promise<boolean>;
  onStatusChange?: (status: "saved" | "saving" | "error") => void;
}

export function useAutosave({
  path,
  draft,
  noteContent,
  originalContent = noteContent,
  enabled = true,
  save,
  onStatusChange,
}: AutosaveOptions) {
  const saveSequence = useRef(0);
  const timer = useRef<number | null>(null);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const lastAttemptedDraft = useRef<string | null>(null);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const current = useRef({ path, draft, noteContent, originalContent, save, onStatusChange });
  current.current = { path, draft, noteContent, originalContent, save, onStatusChange };

  useEffect(() => {
    setStatus("saved");
    current.current.onStatusChange?.("saved");
    saveSequence.current += 1;
  }, [path]);

  const scheduleSave = useCallback((targetPath: string, targetDraft: string, targetNoteContent: string | undefined, targetOriginalContent: string | null | undefined) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (!enabled || !targetPath || targetNoteContent === undefined) return;
    if (targetDraft === targetNoteContent || targetOriginalContent == null) return;
    if (inFlight.current) return;

    const sequence = ++saveSequence.current;
    const originalForSave = targetOriginalContent;
    const scheduled = window.setTimeout(() => {
      timer.current = null;
      if (inFlight.current) return;
      setStatus("saving");
      current.current.onStatusChange?.("saving");
      lastAttemptedDraft.current = targetDraft;
      const request = current.current.save(targetPath, targetDraft, originalForSave);
      inFlight.current = request;
      let savedResult = false;
      void request.then((saved) => {
        savedResult = saved;
        if (sequence === saveSequence.current) {
          const nextStatus = saved ? "saved" : "error";
          setStatus(nextStatus);
          current.current.onStatusChange?.(nextStatus);
        }
      }).finally(() => {
        if (inFlight.current === request) inFlight.current = null;
        if (sequence === saveSequence.current && !savedResult) {
          const latest = current.current;
          if (latest.draft !== lastAttemptedDraft.current && latest.draft !== latest.noteContent && latest.originalContent != null) {
            scheduleSave(latest.path, latest.draft, latest.noteContent, latest.originalContent);
          }
        }
      });
    }, 650);
    timer.current = scheduled;
  }, [enabled]);

  useEffect(() => {
    scheduleSave(path, draft, noteContent, originalContent);
  }, [scheduleSave, path, draft, noteContent, originalContent]);

  const saveNow = useCallback(async () => {
    const value = current.current;
    if (!value.path || value.noteContent === undefined || value.draft === value.noteContent) return true;
    if (value.originalContent == null) return false;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (inFlight.current && !await inFlight.current) return false;
    const latest = current.current;
    if (!latest.path || latest.noteContent === undefined || latest.draft === latest.noteContent) return true;
    if (latest.originalContent == null) return false;
    const sequence = ++saveSequence.current;
    setStatus("saving");
    latest.onStatusChange?.("saving");
    const request = latest.save(latest.path, latest.draft, latest.originalContent);
    inFlight.current = request;
    try {
      const saved = await request;
      if (sequence === saveSequence.current) {
        const next = saved ? "saved" : "error";
        setStatus(next);
        latest.onStatusChange?.(next);
      }
      return saved;
    } finally {
      if (inFlight.current === request) inFlight.current = null;
    }
  }, []);
  return { status, saveSequence, saveNow };
}
