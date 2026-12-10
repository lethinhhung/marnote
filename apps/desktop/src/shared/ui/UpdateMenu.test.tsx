import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UpdateMenu } from "./UpdateMenu";

const { check, ask, message, relaunch, listen, triggerMenu, isTauri, update } = vi.hoisted(() => {
  let handler: (() => void) | undefined;
  const update = { version: "0.5.4", downloadAndInstall: vi.fn(), close: vi.fn() };
  return {
    check: vi.fn(), ask: vi.fn(), message: vi.fn(), relaunch: vi.fn(), isTauri: vi.fn(), update,
    listen: vi.fn((_event: string, callback: () => void) => { handler = callback; return Promise.resolve(vi.fn()); }),
    triggerMenu: () => handler?.(),
  };
});
vi.mock("@tauri-apps/api/core", () => ({ isTauri }));
vi.mock("@tauri-apps/api/event", () => ({ listen }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ ask, message }));
vi.mock("@tauri-apps/plugin-process", () => ({ relaunch }));
vi.mock("@tauri-apps/plugin-updater", () => ({ check }));

describe("UpdateMenu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isTauri.mockReturnValue(true);
    message.mockResolvedValue("Ok");
    update.downloadAndInstall.mockResolvedValue(undefined);
    update.close.mockResolvedValue(undefined);
  });

  it("checks for updates from the native menu and reports when current", async () => {
    check.mockResolvedValue(null);
    render(<UpdateMenu />);
    await waitFor(() => expect(listen).toHaveBeenCalledOnce());

    act(() => triggerMenu());

    await waitFor(() => expect(message).toHaveBeenCalledWith("Marnote is up to date", "Marnote"));
  });

  it("confirms, installs, closes the update resource, and restarts", async () => {
    check.mockResolvedValue(update);
    ask.mockResolvedValue(true);
    render(<UpdateMenu />);
    await waitFor(() => expect(listen).toHaveBeenCalledOnce());

    act(() => triggerMenu());

    await waitFor(() => expect(relaunch).toHaveBeenCalledOnce());
    expect(ask).toHaveBeenCalledWith("Version 0.5.4 is available. Install and restart Marnote?", "Marnote");
    expect(update.downloadAndInstall).toHaveBeenCalledOnce();
    expect(update.close).toHaveBeenCalledOnce();
  });

  it("releases the update resource when installation is declined", async () => {
    check.mockResolvedValue(update);
    ask.mockResolvedValue(false);
    render(<UpdateMenu />);
    await waitFor(() => expect(listen).toHaveBeenCalledOnce());

    act(() => triggerMenu());

    await waitFor(() => expect(update.close).toHaveBeenCalledOnce());
    expect(update.downloadAndInstall).not.toHaveBeenCalled();
    expect(relaunch).not.toHaveBeenCalled();
  });

  it("reports update check failures in a native error dialog", async () => {
    check.mockRejectedValue(new Error("offline"));
    render(<UpdateMenu />);
    await waitFor(() => expect(listen).toHaveBeenCalledOnce());

    act(() => triggerMenu());

    await waitFor(() => expect(message).toHaveBeenCalledWith(
      "Update failed: Error: offline",
      { title: "Marnote", kind: "error" },
    ));
  });
});
