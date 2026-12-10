import { useEffect, useRef } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export function useWindowSaveGuard(saveCurrent: () => Promise<boolean>) {
  const closeCurrent = useRef(saveCurrent);
  closeCurrent.current = saveCurrent;
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    void getCurrentWindow().onCloseRequested(async event => {
      event.preventDefault();
      if (await closeCurrent.current()) await getCurrentWindow().destroy();
    }).then(dispose => { unlisten = dispose; });
    return () => unlisten?.();
  }, []);
}
