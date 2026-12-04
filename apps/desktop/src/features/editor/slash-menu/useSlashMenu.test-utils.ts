import { vi } from "vitest";
import type { Editor } from "@tiptap/react";
import { Schema } from "@tiptap/pm/model";
import { EditorState as PMEditorState, TextSelection } from "@tiptap/pm/state";

export const testSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
  },
});

export function createMockEditor(text: string, parentOffset: number): Editor {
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
