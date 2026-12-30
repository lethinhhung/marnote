import { act, renderHook } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { useCopyToClipboard } from "./useCopyToClipboard";

type ClipboardMock = { writeText: ReturnType<typeof vi.fn> };

function setClipboard(writeText: ClipboardMock["writeText"]) {
  (navigator as unknown as { clipboard?: ClipboardMock }).clipboard = { writeText };
}

describe("useCopyToClipboard", () => {
  const originalClipboard = (navigator as unknown as { clipboard?: ClipboardMock }).clipboard;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    (navigator as unknown as { clipboard?: ClipboardMock }).clipboard = originalClipboard;
  });

  it("starts with copied false", () => {
    setClipboard(vi.fn().mockResolvedValue(undefined));
    const { result } = renderHook(() => useCopyToClipboard());
    expect(result.current.copied).toBe(false);
  });

  it("writes text to the clipboard and sets copied true", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy("hello world");
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith("hello world");
    expect(result.current.copied).toBe(true);
  });

  it("clears copied after the default 1400ms", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy("note");
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1399);
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.copied).toBe(false);
  });

  it("clears copied after a custom clearAfterMs", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard({ clearAfterMs: 250 }));

    await act(async () => {
      await result.current.copy("note");
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current.copied).toBe(false);
  });

  it("sets copied false when the clipboard write fails", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("clipboard denied"));
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy("note");
    });

    expect(writeText).toHaveBeenCalledWith("note");
    expect(result.current.copied).toBe(false);
  });
});
