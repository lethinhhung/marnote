import { Schema, type Node } from "@tiptap/pm/model";
import { EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { vi } from "vitest";
import type { Editor } from "@tiptap/react";

export function createEditorState(schema: Schema, doc: Node, textPos = 5) {
  const base = EditorState.create({ schema, doc });
  const state = base.apply(base.tr.setSelection(TextSelection.create(doc, textPos)));
  const dispatch = vi.fn<(transaction: Transaction) => void>();
  return { editor: { state, view: { dispatch } } as unknown as Editor, dispatch };
}

export function alignments(transaction: Transaction): (string | null)[] {
  const result: (string | null)[] = [];
  transaction.doc.firstChild?.forEach((row) => row.forEach((cell) => result.push(cell.attrs.align)));
  return result;
}
