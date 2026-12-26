import { useEffect, useState } from "react";
import { readFile } from "../platform/workspace";
import { isExternalConflict } from "./workspaceConflict";

export function useExternalNoteContent(rootPath: string | undefined, path: string, saved: string | undefined, {
  draft, dirty, expected,
}: { draft: string; dirty: boolean; expected?: string }) {
  const [external, setExternal] = useState<string | null>(null);

  useEffect(() => { setExternal(null); }, [rootPath, path]);
  useEffect(() => {
    if (!rootPath || !path || saved === undefined) return;
    if (dirty && expected !== undefined && expected !== saved) setExternal(saved);
    let active = true;
    const timer = window.setInterval(() => {
      void readFile(rootPath, path).then(value => {
        if (active && isExternalConflict(value.content, saved, draft)) setExternal(value.content);
      }).catch(() => undefined);
    }, 2500);
    return () => { active = false; window.clearInterval(timer); };
  }, [rootPath, path, saved, draft, dirty, expected]);

  return { external, clearExternal: () => setExternal(null) };
}
