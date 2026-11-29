import { Schema, type Node } from "@tiptap/pm/model";
import { EditorState, TextSelection, type Transaction } from "@tiptap/pm/state";
import { describe, expect, it, vi } from "vitest";
import type { Editor } from "@tiptap/react";
import { setColumnAlignment } from "./tableAlignment";

const schema = new Schema({
  topNode: "doc",
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
    table: { content: "tableRow+", group: "block", tableRole: "table" },
    tableRow: { content: "tableCell+", tableRole: "row" },
    tableCell: {
      content: "block+", tableRole: "cell",
      attrs: { align: { default: null }, colspan: { default: 1 }, rowspan: { default: 1 } },
    },
  },
});

function tableDoc(firstAlignment: string | null = null): Node {
  const cell = (value: string, align: string | null = null) => schema.nodes.tableCell.create(
    { align }, schema.nodes.paragraph.create(null, schema.text(value)),
  );
  const rows = [[cell("a", firstAlignment), cell("b")], [cell("c"), cell("d")]]
    .map((cells) => schema.nodes.tableRow.create(null, cells));
  return schema.nodes.doc.create(null, schema.nodes.table.create(null, rows));
}

function tableDocWithColumnAligned(columnAlignments: (string | null)[]): Node {
  const cell = (value: string, align: string | null = null) => schema.nodes.tableCell.create(
    { align }, schema.nodes.paragraph.create(null, schema.text(value)),
  );
  const rows = [
    [cell("a", columnAlignments[0]), cell("b", columnAlignments[1])],
    [cell("c", columnAlignments[0]), cell("d", columnAlignments[1])],
  ].map((cells) => schema.nodes.tableRow.create(null, cells));
  return schema.nodes.doc.create(null, schema.nodes.table.create(null, rows));
}

function createEditorState(doc: Node, textPos = 5) {
  const base = EditorState.create({ schema, doc });
  const state = base.apply(base.tr.setSelection(TextSelection.create(doc, textPos)));
  const dispatch = vi.fn<(transaction: Transaction) => void>();
  return { editor: { state, view: { dispatch } } as unknown as Editor, dispatch };
}

function setup(doc = tableDoc()) {
  return createEditorState(doc);
}

function alignments(transaction: Transaction): (string | null)[] {
  const result: (string | null)[] = [];
  transaction.doc.firstChild?.forEach((row) => row.forEach((cell) => result.push(cell.attrs.align)));
  return result;
}

describe("setColumnAlignment", () => {
  it("updates each cell in the current column and dispatches the transaction", () => {
    const { editor, dispatch } = setup();

    expect(setColumnAlignment(editor, "center")).toBe(true);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(alignments(dispatch.mock.calls[0][0])).toEqual(["center", null, "center", null]);
  });

  it("does not dispatch when the requested alignment makes no document change", () => {
    const dispatch = vi.fn<(transaction: Transaction) => void>();
    // Both cells in column 0 already have "left" alignment
    const doc = tableDocWithColumnAligned(["left", null]);
    const { editor } = createEditorState(doc);
    editor.view.dispatch = dispatch;

    // Mock the transaction to have docChanged = false
    const mockTr = {
      docChanged: false,
      setNodeMarkup: vi.fn(),
    } as unknown as Transaction;
    vi.spyOn(editor.state, "tr", "get").mockReturnValue(mockTr);

    expect(setColumnAlignment(editor, "left")).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("preserves colspan when aligning a column containing a colspan cell", () => {
    const cell = (value: string, align: string | null = null, colspan: number = 1) => schema.nodes.tableCell.create(
      { align, colspan }, schema.nodes.paragraph.create(null, schema.text(value)),
    );

    // Valid table: both rows have 2 visual columns
    // Row 1: Cell A (colspan=2) -> occupies visual columns 0,1
    // Row 2: Cell C (colspan=1), Cell D (colspan=1) -> occupies visual columns 0,1
    const row1 = schema.nodes.tableRow.create(null, [
      cell("A", null, 2),  // colspan=2
    ]);
    const row2 = schema.nodes.tableRow.create(null, [
      cell("C"),
      cell("D"),
    ]);

    const doc = schema.nodes.doc.create(null, schema.nodes.table.create(null, [row1, row2]));

    // Find position inside Cell A
    let aPos = -1;
    doc.descendants((node, pos) => {
      if (node.type.name === "text" && node.text === "A") {
        aPos = pos;
        return false;
      }
      return true;
    });

    expect(aPos).toBeGreaterThan(0);

    const { editor, dispatch } = createEditorState(doc, aPos);

    // Apply alignment - should align visual column 0 (Cell A)
    const result = setColumnAlignment(editor, "center");
    expect(result).toBe(true);
    expect(dispatch).toHaveBeenCalledTimes(1);

    const tr = dispatch.mock.calls[0][0] as Transaction;
    const aligns = alignments(tr);
    // Expected: A=center (colspan=2 preserved), C=center, D=null
    expect(aligns).toEqual(["center", "center", null]);

    // Verify colspan is preserved on Cell A
    const table = tr.doc.firstChild!;
    const row1Node = table.firstChild!;
    const cellA = row1Node.firstChild!;
    expect(cellA.attrs.colspan).toBe(2);
  });
});
