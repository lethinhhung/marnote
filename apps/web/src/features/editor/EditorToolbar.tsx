import { useEditorState, type Editor } from "@tiptap/react";
import { Bold, Braces, Code, Heading1, Heading2, Heading3, Italic, List, ListChecks, ListOrdered, Minus, Pilcrow, Quote, Save, Strikethrough, Table2 } from "lucide-react";

const actions = [
  ["Paragraph", Pilcrow, (e: Editor) => e.chain().focus().setParagraph().run(), "paragraph"],
  ["Heading 1", Heading1, (e: Editor) => e.chain().focus().toggleHeading({ level: 1 }).run(), "heading"],
  ["Heading 2", Heading2, (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run(), "heading"],
  ["Heading 3", Heading3, (e: Editor) => e.chain().focus().toggleHeading({ level: 3 }).run(), "heading"],
  ["Bold", Bold, (e: Editor) => e.chain().focus().toggleBold().run(), "bold"],
  ["Italic", Italic, (e: Editor) => e.chain().focus().toggleItalic().run(), "italic"],
  ["Strikethrough", Strikethrough, (e: Editor) => e.chain().focus().toggleStrike().run(), "strike"],
  ["Inline code", Code, (e: Editor) => e.chain().focus().toggleCode().run(), "code"],
  ["Code block", Braces, (e: Editor) => e.chain().focus().toggleCodeBlock().run(), "codeBlock"],
  ["Bullet list", List, (e: Editor) => e.chain().focus().toggleBulletList().run(), "bulletList"],
  ["Numbered list", ListOrdered, (e: Editor) => e.chain().focus().toggleOrderedList().run(), "orderedList"],
  ["Task list", ListChecks, (e: Editor) => e.chain().focus().toggleTaskList().run(), "taskList"],
  ["Quote", Quote, (e: Editor) => e.chain().focus().toggleBlockquote().run(), "blockquote"],
  ["Divider", Minus, (e: Editor) => e.chain().focus().setHorizontalRule().run(), "horizontalRule"],
] as const;

export function EditorToolbar({ editor, source, dirty, saving, onSave }: { editor: Editor | null; source: boolean; dirty: boolean; saving: boolean; onSave: () => void }) {
  const active = useEditorState({ editor, selector: ({ editor: current }) => actions.map(([, , , name], i) => i === 1 || i === 2 || i === 3 ? !!current?.isActive(name, { level: i }) : !!current?.isActive(name)) });
  return <div className="toolbar" role="toolbar" aria-label="Formatting">
    <div className="toolbar-actions">
      {actions.map(([label, Icon, run], index) => <button key={label} type="button" className={active?.[index] ? "tool active" : "tool"} title={label} aria-label={label} aria-pressed={!!active?.[index]} disabled={!editor || source} onMouseDown={event => event.preventDefault()} onClick={() => editor && run(editor)}><Icon size={15} /></button>)}
      <button type="button" className="tool" title="Insert table" aria-label="Insert table" disabled={!editor || source} onMouseDown={event => event.preventDefault()} onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={15} /></button>
    </div>
    <span className="toolbar-spacer" />
    <button type="button" className="tool toolbar-save" onClick={onSave} disabled={!dirty || saving} title="Save note (⌘S / Ctrl+S)" aria-label="Save note"><Save size={14} /><span>Save</span></button>
  </div>;
}
