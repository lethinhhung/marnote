import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useWindowSaveGuard } from "./useWindowSaveGuard";

const mocks = vi.hoisted(() => ({ isTauri: vi.fn(), onCloseRequested: vi.fn(), destroy: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ isTauri: mocks.isTauri }));
vi.mock("@tauri-apps/api/window", () => ({ getCurrentWindow: () => ({ onCloseRequested: mocks.onCloseRequested, destroy: mocks.destroy }) }));

describe("useWindowSaveGuard", () => {
  let requestClose: (event: { preventDefault: () => void }) => Promise<void>;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isTauri.mockReturnValue(true);
    mocks.destroy.mockResolvedValue(undefined);
    mocks.onCloseRequested.mockImplementation(handler => {
      requestClose = handler;
      return Promise.resolve(() => {});
    });
  });

  it("saves then force closes without recursively requesting close", async () => {
    const save = vi.fn().mockResolvedValue(true);
    renderHook(() => useWindowSaveGuard(save));
    await waitFor(() => expect(requestClose).toBeDefined());
    const preventDefault = vi.fn();

    await act(() => requestClose({ preventDefault }));

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();
    expect(mocks.destroy).toHaveBeenCalledOnce();
  });

  it("keeps the window open when saving is rejected", async () => {
    const save = vi.fn().mockResolvedValue(false);
    renderHook(() => useWindowSaveGuard(save));
    await waitFor(() => expect(requestClose).toBeDefined());

    await act(() => requestClose({ preventDefault: vi.fn() }));

    expect(mocks.destroy).not.toHaveBeenCalled();
  });
});
