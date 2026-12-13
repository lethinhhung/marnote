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

  it("stale save completion does not overwrite status from a newer save", async () => {
    let firstSaveResolve: (value: boolean) => void;
    let secondSaveResolve: (value: boolean) => void;

    const save = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            firstSaveResolve = resolve;
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            secondSaveResolve = resolve;
          })
      );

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

    rerender({ draft: "first change" });
    await act(async () => {
      vi.advanceTimersByTime(650);
    });

    rerender({ draft: "second change" });
    await act(async () => {
      vi.advanceTimersByTime(650);
    });

    expect(save).toHaveBeenCalledTimes(2);

    await act(async () => {
      secondSaveResolve!(true);
      await vi.runAllTimersAsync();
    });

    expect(onStatusChange).toHaveBeenLastCalledWith("saved");

    await act(async () => {
      firstSaveResolve!(false);
      await vi.runAllTimersAsync();
    });

    expect(onStatusChange).toHaveBeenLastCalledWith("saved");
    expect(result.current.status).toBe("saved");
  });
});
