import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

const { readFile } = vi.hoisted(() => ({ readFile: vi.fn() }));
vi.mock("../platform/workspace", () => ({ readFile }));

import { useExternalNoteContent } from "./useExternalNoteContent";

const defaultProps = {
  rootPath: "/workspace",
  path: "note.md",
  saved: "saved content",
  draft: "saved content",
  dirty: false,
  expected: "saved content",
};

function render(overrides: Record<string, unknown> = {}) {
  return renderHook(
    ({ rootPath, path, saved, draft, dirty, expected }) =>
      useExternalNoteContent(rootPath, path, saved, { draft, dirty, expected }),
    { initialProps: { ...defaultProps, ...overrides } },
  );
}

describe("useExternalNoteContent", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    readFile.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("detects external content that differs from both saved and draft", async () => {
    readFile.mockResolvedValue({ path: "note.md", content: "external edit", modifiedMs: 0 });
    const { result } = render({ dirty: true });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBe("external edit");
  });

  it("does not flag external content that matches the saved version", async () => {
    readFile.mockResolvedValue({ path: "note.md", content: "saved content", modifiedMs: 0 });
    const { result } = render({ dirty: true });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBeNull();
  });

  it("does not flag external content that matches the local draft", async () => {
    readFile.mockResolvedValue({ path: "note.md", content: "local draft", modifiedMs: 0 });
    const { result } = render({ dirty: true, draft: "local draft" });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBeNull();
  });

  it("stays idle when reading the file fails", async () => {
    readFile.mockRejectedValue(new Error("gone"));
    const { result } = render({ dirty: true });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBeNull();
  });

  it("flags a discrepancy between expected and saved content immediately", () => {
    const { result } = render({ dirty: true, expected: "older", saved: "saved content" });
    expect(result.current.external).toBe("saved content");
  });

  it("does not flag a conflict for a restored draft without an original", () => {
    const { result } = render({ dirty: true, expected: undefined, saved: "saved content", draft: "draft content" });
    expect(result.current.external).toBeNull();
  });

  it("resets external content when the note changes", async () => {
    readFile.mockResolvedValue({ path: "note.md", content: "external edit", modifiedMs: 0 });
    const { result, rerender } = render({ dirty: true });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBe("external edit");
    rerender({ ...defaultProps, dirty: true, path: "other.md" });
    expect(result.current.external).toBeNull();
  });

  it("clears external content on demand", async () => {
    readFile.mockResolvedValue({ path: "note.md", content: "external edit", modifiedMs: 0 });
    const { result } = render({ dirty: true });
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.external).toBe("external edit");
    act(() => {
      result.current.clearExternal();
    });
    expect(result.current.external).toBeNull();
  });
});
