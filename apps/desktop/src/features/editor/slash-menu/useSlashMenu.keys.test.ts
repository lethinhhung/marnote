import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { Editor } from "@tiptap/react";
import { useSlashMenu } from "./useSlashMenu";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { createMockEditor } from "./useSlashMenu.test-utils";

describe("useSlashMenu keys", () => {
  let editorRef: { current: Editor | null };

  beforeEach(() => {
    editorRef = { current: null };
  });

  it("dispatches Enter selection through the supplied slash action handler", () => {
    const { result } = renderHook(() => useSlashMenu({ editorRef }));
    editorRef.current = createMockEditor("/link", 5);
    act(() => result.current.handleEditorUpdate());
    const onSelect = vi.fn();
    const target = document.createElement("div");
    target.className = "ProseMirror";
    const event = { key: "Enter", target, preventDefault: vi.fn() } as unknown as ReactKeyboardEvent;

    act(() => result.current.keys(event, onSelect));

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith("link");
  });

  it("does not swallow Enter when no slash command matches", () => {
    const { result } = renderHook(() => useSlashMenu({ editorRef }));
    editorRef.current = createMockEditor("/nonexistent", 12);
    act(() => result.current.handleEditorUpdate());
    const onSelect = vi.fn();
    const target = document.createElement("div");
    target.className = "ProseMirror";
    const event = { key: "Enter", target, preventDefault: vi.fn() } as unknown as ReactKeyboardEvent;

    act(() => result.current.keys(event, onSelect));

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(result.current.slash).not.toBeNull();
  });
});
