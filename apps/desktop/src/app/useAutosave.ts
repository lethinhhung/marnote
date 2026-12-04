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
  const savingNow = useRef(false);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const current = useRef({ path, draft, noteContent, originalContent, save, onStatusChange });
  current.current = { path, draft, noteContent, originalContent, save, onStatusChange };

  useEffect(() => {
    setStatus("saved");
    current.current.onStatusChange?.("saved");
    saveSequence.current += 1;
  }, [path]);

  useEffect(() => {
    if (!enabled || !path || noteContent === undefined) return;
    if (draft === noteContent || originalContent == null) return;
    if (savingNow.current) return;

    const sequence = ++saveSequence.current;
    const scheduled = window.setTimeout(() => {
      timer.current = null;
      setStatus("saving");
      current.current.onStatusChange?.("saving");
      void current.current.save(path, draft, originalContent).then((saved) => {
        if (sequence === saveSequence.current) {
          const nextStatus = saved ? "saved" : "error";
          setStatus(nextStatus);
          current.current.onStatusChange?.(nextStatus);
        }
      });
    }, 650);
    timer.current = scheduled;
    return () => window.clearTimeout(scheduled);
  }, [draft, path, noteContent, originalContent, enabled]);

  const saveNow = useCallback(async () => {
    const value = current.current;
    if (!value.path || value.noteContent === undefined || value.draft === value.noteContent) return true;
    if (value.originalContent == null) return false;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    const sequence = ++saveSequence.current;
    setStatus("saving");
    value.onStatusChange?.("saving");
    savingNow.current = true;
    try {
      const saved = await value.save(value.path, value.draft, value.originalContent);
      if (sequence === saveSequence.current) {
        const next = saved ? "saved" : "error";
        setStatus(next);
        value.onStatusChange?.(next);
      }
      return saved;
    } finally {
      savingNow.current = false;
    }
  }, []);
  return { status, saveSequence, saveNow };
}
