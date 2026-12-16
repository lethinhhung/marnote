import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHeaderSearch } from "./useHeaderSearch";

const ctrlK = () => fireEvent.keyDown(window, { key: "k", ctrlKey: true });

describe("useHeaderSearch", () => {
  let onToggleExplorer: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onToggleExplorer = vi.fn();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("opens the search on Ctrl+K and does not toggle the explorer", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));
    expect(result.current.searchOpen).toBe(false);

    act(() => {
      ctrlK();
    });

    expect(result.current.searchOpen).toBe(true);
    expect(onToggleExplorer).not.toHaveBeenCalled();
  });

  it("opens the search on Cmd+K (meta key)", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      fireEvent.keyDown(window, { key: "k", metaKey: true });
    });

    expect(result.current.searchOpen).toBe(true);
  });

  it("is case-insensitive for the shortcut key", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      fireEvent.keyDown(window, { key: "K", ctrlKey: true });
    });

    expect(result.current.searchOpen).toBe(true);
  });

  it("toggles the explorer on Ctrl+Shift+B without opening the search", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      fireEvent.keyDown(window, { key: "b", ctrlKey: true, shiftKey: true });
    });

    expect(onToggleExplorer).toHaveBeenCalledTimes(1);
    expect(result.current.searchOpen).toBe(false);
  });

  it("closes the search on Escape when it is open", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      ctrlK();
    });
    expect(result.current.searchOpen).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(result.current.searchOpen).toBe(false);
  });

  it("leaves the search closed when Escape is pressed while already closed", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(result.current.searchOpen).toBe(false);
  });

  it("ignores unrelated keys", () => {
    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      fireEvent.keyDown(window, { key: "j", ctrlKey: true });
    });

    expect(result.current.searchOpen).toBe(false);
    expect(onToggleExplorer).not.toHaveBeenCalled();
  });

  it("restores focus to the previously focused element when closing the search", async () => {
    const target = document.createElement("button");
    target.type = "button";
    document.body.appendChild(target);
    target.focus();
    expect(document.activeElement).toBe(target);

    const { result } = renderHook(() => useHeaderSearch(onToggleExplorer));

    act(() => {
      ctrlK();
    });
    expect(result.current.searchOpen).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(result.current.searchOpen).toBe(false);

    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(document.activeElement).toBe(target);
  });
});
