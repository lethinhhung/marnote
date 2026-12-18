import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Editor } from "@tiptap/react";
import type { KeyboardEvent } from "react";
import { useEditorEmoji } from "./useEditorEmoji";

function editorFor(text: string) {
  const insertContentAt = vi.fn();
  const setTextSelection = vi.fn();
  const run = vi.fn();
  const commands = { insertContentAt, setTextSelection, focus: () => commands, run };
  insertContentAt.mockReturnValue(commands);
  setTextSelection.mockReturnValue(commands);
  const chain = vi.fn(() => commands);
  const editor = { state: { selection: { empty: true, $from: { parent: { type: { name: "paragraph" }, isTextblock: true, textContent: text }, parentOffset: text.length, pos: text.length + 1 } } }, view: { coordsAtPos: () => ({ bottom: 20, left: 30 }) }, chain } as unknown as Editor;
  return { editor, insertContentAt, setTextSelection, run };
}

function pressKey(result: { current: ReturnType<typeof useEditorEmoji> }, key: string) {
  const event = {
    key,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    nativeEvent: new KeyboardEvent("keydown", { key }),
    currentTarget: document.body,
    target: document.body,
  } as unknown as KeyboardEvent<HTMLDivElement>;
  act(() => result.current.keys(event));
}

describe("useEditorEmoji", () => {
  it("suggests matching names and replaces the shortcode when chosen", () => {
    const mock = editorFor("hello :smi");
    const { result } = renderHook(() => useEditorEmoji({ editorRef: { current: mock.editor } }));
    act(() => result.current.update());
    expect(result.current.menu?.query).toBe("smi");
    expect(result.current.matches).toContain("smile");
    act(() => result.current.choose("smile"));
    expect(mock.insertContentAt).toHaveBeenCalledWith({ from: 7, to: 11 }, "😄");
    expect(result.current.menu).toBeNull();
  });

  it("converts a completed shortcode on colon key press and leaves unknown names alone", () => {
    const mock = editorFor(":heart");
    const { result } = renderHook(() => useEditorEmoji({ editorRef: { current: mock.editor } }));
    act(() => result.current.update());
    expect(result.current.menu?.query).toBe("heart");
    pressKey(result, ":");
    expect(mock.insertContentAt).toHaveBeenCalledWith({ from: 1, to: 7 }, "❤️");
    expect(result.current.menu).toBeNull();

    const unknown = editorFor(":not_a_shortcode");
    const next = renderHook(() => useEditorEmoji({ editorRef: { current: unknown.editor } }));
    act(() => next.result.current.update());
    expect(next.result.current.menu?.query).toBe("not_a_shortcode");
    pressKey(next.result, ":");
    expect(unknown.insertContentAt).not.toHaveBeenCalled();
    expect(next.result.current.menu).not.toBeNull();
  });

  it("does not show menu for shortcodes with invalid characters like hyphen or plus", () => {
    const hyphen = editorFor("hello :thumbs-up");
    const { result: hyphenResult } = renderHook(() => useEditorEmoji({ editorRef: { current: hyphen.editor } }));
    act(() => hyphenResult.current.update());
    expect(hyphenResult.current.menu).toBeNull();

    const plus = editorFor("hello :smile+face");
    const { result: plusResult } = renderHook(() => useEditorEmoji({ editorRef: { current: plus.editor } }));
    act(() => plusResult.current.update());
    expect(plusResult.current.menu).toBeNull();

    const space = editorFor("hello :thumbs up");
    const { result: spaceResult } = renderHook(() => useEditorEmoji({ editorRef: { current: space.editor } }));
    act(() => spaceResult.current.update());
    expect(spaceResult.current.menu).toBeNull();
  });

  it("shows menu for valid shortcodes with underscores", () => {
    const valid = editorFor("hello :thumbs_up");
    const { result } = renderHook(() => useEditorEmoji({ editorRef: { current: valid.editor } }));
    act(() => result.current.update());
    expect(result.current.menu?.query).toBe("thumbs_up");
    expect(result.current.matches).toContain("thumbs_up");
  });
});
