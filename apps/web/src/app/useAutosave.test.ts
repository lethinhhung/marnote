import { act, renderHook } from "@testing-library/react";
import { useAutosave } from "./useAutosave";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

describe("useAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not start save before 650ms debounce", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ draft }) =>
        useAutosave({
          path: "/test/note.md",
          draft,
          noteContent: "initial content",
          save,
          onStatusChange,
        }),
      { initialProps: { draft: "initial content" } }
    );

    expect(result.current.status).toBe("saved");
    expect(onStatusChange).toHaveBeenCalledWith("saved");

    rerender({ draft: "modified content" });

    await act(async () => {
      vi.advanceTimersByTime(649);
    });

    expect(save).not.toHaveBeenCalled();
    expect(onStatusChange).not.toHaveBeenCalledWith("saving");
  });

  it("starts save after 650ms debounce and transitions through saving to saved", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ draft }) =>
        useAutosave({
          path: "/test/note.md",
          draft,
          noteContent: "original content",
          save,
          onStatusChange,
        }),
      { initialProps: { draft: "original content" } }
    );

    expect(result.current.status).toBe("saved");

    rerender({ draft: "modified content" });

    await act(async () => {
      vi.advanceTimersByTime(649);
    });

    expect(save).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("/test/note.md", "modified content", "original content");
    expect(onStatusChange).toHaveBeenCalledWith("saving");

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(onStatusChange).toHaveBeenCalledWith("saved");
    expect(result.current.status).toBe("saved");
  });

  it("does not save when draft equals note content", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result } = renderHook(
      ({ draft }) =>
        useAutosave({
          path: "/test/note.md",
          draft,
          noteContent: "same content",
          save,
          onStatusChange,
        }),
      { initialProps: { draft: "same content" } }
    );

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.status).toBe("saved");
    expect(save).not.toHaveBeenCalled();
    expect(onStatusChange).not.toHaveBeenCalledWith("saving");
  });

  it("sets error status when save fails", async () => {
    const save = vi.fn().mockResolvedValue(false);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ draft }) =>
        useAutosave({
          path: "/test/note.md",
          draft,
          noteContent: "original content",
          save,
          onStatusChange,
        }),
      { initialProps: { draft: "original content" } }
    );

    rerender({ draft: "modified content" });

    await act(async () => {
      vi.advanceTimersByTime(650);
    });

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(onStatusChange).toHaveBeenCalledWith("saving");
    expect(onStatusChange).toHaveBeenCalledWith("error");
    expect(result.current.status).toBe("error");
  });

  it("resets status to saved when path changes", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ path, draft }) =>
        useAutosave({
          path,
          draft,
          noteContent: "original content",
          save,
          onStatusChange,
        }),
      { initialProps: { path: "/test/note1.md", draft: "original content" } }
    );

    expect(result.current.status).toBe("saved");

    rerender({ path: "/test/note2.md", draft: "original content" });

    expect(result.current.status).toBe("saved");
    expect(onStatusChange).toHaveBeenCalledWith("saved");
  });

  it("saveNow saves immediately and returns the save result", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ draft }) =>
        useAutosave({
          path: "/test/note.md",
          draft,
          noteContent: "original content",
          save,
          onStatusChange,
        }),
      { initialProps: { draft: "original content" } }
    );

    rerender({ draft: "modified content" });

    const saved = await act(async () => {
      return result.current.saveNow();
    });

    expect(saved).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("/test/note.md", "modified content", "original content");
    expect(onStatusChange).toHaveBeenCalledWith("saving");
    expect(onStatusChange).toHaveBeenCalledWith("saved");
    expect(result.current.status).toBe("saved");
  });

  it("retries a newer draft when an autosave fails while further edits are in flight", async () => {
    let resolveFirst: (value: boolean) => void;
    const save = vi.fn()
      .mockImplementationOnce(() => new Promise<boolean>(resolve => { resolveFirst = resolve; }))
      .mockResolvedValue(true);
    const onStatusChange = vi.fn();

    const { result, rerender } = renderHook(
      ({ draft, noteContent }) => useAutosave({ path: "/test/note.md", draft, noteContent, save, onStatusChange }),
      { initialProps: { draft: "original content", noteContent: "original content" } }
    );

    rerender({ draft: "first change", noteContent: "original content" });
    await act(async () => {
      vi.advanceTimersByTime(650);
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("/test/note.md", "first change", "original content");

    // Edit again while the first save is still in flight.
    rerender({ draft: "second change", noteContent: "original content" });
    expect(save).toHaveBeenCalledTimes(1);

    // The first save fails (e.g. quota exceeded); no dependency changes so the
    // effect would not re-run on its own. The newer draft must still be retried.
    await act(async () => {
      resolveFirst!(false);
    });
    expect(result.current.status).toBe("error");

    await act(async () => {
      vi.advanceTimersByTime(650);
    });

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenNthCalledWith(2, "/test/note.md", "second change", "original content");
    expect(result.current.status).toBe("saved");
    expect(onStatusChange).toHaveBeenLastCalledWith("saved");
  });

  it("serializes autosaves and saves newer drafts against the latest content", async () => {
    let firstSaveResolve: (value: boolean) => void;
    const save = vi.fn()
      .mockImplementationOnce(() => new Promise<boolean>(resolve => { firstSaveResolve = resolve; }))
      .mockResolvedValueOnce(true);
    const { rerender } = renderHook(
      ({ draft, noteContent }) => useAutosave({ path: "/test/note.md", draft, noteContent, save }),
      { initialProps: { draft: "original content", noteContent: "original content" } }
    );

    rerender({ draft: "first change", noteContent: "original content" });
    await act(async () => { vi.advanceTimersByTime(650); });
    rerender({ draft: "second change", noteContent: "original content" });
    await act(async () => { vi.advanceTimersByTime(650); });
    expect(save).toHaveBeenCalledTimes(1);

    await act(async () => { firstSaveResolve!(true); });
    rerender({ draft: "second change", noteContent: "first change" });
    await act(async () => { vi.advanceTimersByTime(650); });
    expect(save).toHaveBeenNthCalledWith(2, "/test/note.md", "second change", "first change");
  });
});
