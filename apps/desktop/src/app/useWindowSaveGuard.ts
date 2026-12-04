import { useEffect, useRef } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export function useWindowSaveGuard(saveCurrent: () => Promise<boolean>) {
  const closePermit = useRef(false);
  const closeCurrent = useRef(saveCurrent);
  closeCurrent.current = saveCurrent;
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    void getCurrentWindow().onCloseRequested(async event => {
      if (closePermit.current) { closePermit.current = false; return; }
      event.preventDefault();
      if (await closeCurrent.current()) { closePermit.current = true; await getCurrentWindow().close(); }
    }).then(dispose => { unlisten = dispose; });
    return () => unlisten?.();
  }, []);
}
