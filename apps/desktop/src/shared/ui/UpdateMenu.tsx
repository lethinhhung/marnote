import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { isDesktop } from "../../platform/dialog";
import { ask, message } from "@tauri-apps/plugin-dialog";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";

export function UpdateMenu() {
  const checking = useRef(false);
  const run = async () => {
    if (checking.current) return;
    checking.current = true;
    try {
      const update = await check();
      if (!update) {
        await message("Marnote is up to date", "Marnote");
        return;
      }
      try {
        if (!await ask(`Version ${update.version} is available. Install and restart Marnote?`, "Marnote")) return;
        await update.downloadAndInstall();
      } finally {
        await update.close();
      }
      await relaunch();
    } catch (error) {
      await message(`Update failed: ${String(error)}`, { title: "Marnote", kind: "error" }).catch(() => undefined);
    } finally {
      checking.current = false;
    }
  };
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (!isDesktop()) return;
    let active = true;
    let unlisten: () => void = () => {};
    void listen("marnote://check-for-updates", () => void runRef.current()).then(stop => {
      if (active) unlisten = stop;
      else stop();
    });
    return () => { active = false; unlisten(); };
  }, []);
  return null;
}
