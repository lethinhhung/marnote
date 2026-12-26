import { useCallback, useState } from "react";

export type UseCopyToClipboard = {
  copied: boolean;
  copy: (text: string) => Promise<void>;
};

export function useCopyToClipboard(options?: { clearAfterMs?: number }): UseCopyToClipboard {
  const [copied, setCopied] = useState(false);
  const clearAfterMs = options?.clearAfterMs ?? 1400;

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), clearAfterMs);
    } catch {
      setCopied(false);
    }
  }, [clearAfterMs]);

  return { copied, copy };
}
