import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { Editor } from "@tiptap/react";
import { useSlashMenu } from "./useSlashMenu";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Schema } from "@tiptap/pm/model";
import { EditorState as PMEditorState, TextSelection } from "@tiptap/pm/state";

const testSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
  },
});

function createMockEditor(text: string, parentOffset: number): Editor {
  const doc = testSchema.nodes.doc.create(null, testSchema.nodes.paragraph.create(null, testSchema.text(text)));
  const state = PMEditorState.create({ schema: testSchema, doc });
  const selection = TextSelection.create(doc, 1 + parentOffset, 1 + parentOffset);
  const stateWithSelection = state.apply(state.tr.setSelection(selection));

  return {
    state: stateWithSelection,
    view: {
      dom: document.createElement("div"),
      coordsAtPos: vi.fn(() => ({ top: 100, bottom: 120, left: 50 })),
    },
  } as unknown as Editor;
}

function keyEvent(key: string): ReactKeyboardEvent {
  const target = document.createElement("div");
  target.className = "ProseMirror";
  return { key, target, preventDefault: vi.fn() } as unknown as ReactKeyboardEvent;
}

describe("useSlashMenu keys", () => {
  let editorRef: { current: Editor | null };

  beforeEach(() => {
    editorRef = { current: null };
  });

  it("dismisses the menu and prevents default on Escape", () => {
    const { result } = renderHook(() => useSlashMenu({ editorRef }));
    editorRef.current = createMockEditor("/link", 5);
    act(() => result.current.handleEditorUpdate());
    expect(result.current.slash).not.toBeNull();

    const event = keyEvent("Escape");
    act(() => result.current.keys(event));

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(result.current.slash).toBeNull();
  });

  it("prevents default and enables keyboard navigation on arrow keys", () => {
    const { result } = renderHook(() => useSlashMenu({ editorRef }));
    editorRef.current = createMockEditor("/link", 5);
    act(() => result.current.handleEditorUpdate());

    const event = keyEvent("ArrowDown");
    act(() => result.current.keys(event));

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(result.current.slashKeyboardNavigation).toBe(true);
  });

  it("prevents default on Enter even when no slash command matches", () => {
    const { result } = renderHook(() => useSlashMenu({ editorRef }));
    editorRef.current = createMockEditor("/nonexistent", 12);
    act(() => result.current.handleEditorUpdate());

    const event = keyEvent("Enter");
    act(() => result.current.keys(event));

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(result.current.slash).not.toBeNull();
  });
});
