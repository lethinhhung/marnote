
import { useEffect, useRef } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import type { Entry } from "../../shared/domain/workspace";
import { BacklinksPanel } from "./links/BacklinksPanel";
import { useLinkedMentionsVisible } from "./links/linkedMentionsPreference";
import { useEditorEmoji } from "./useEditorEmoji";
import { InlineEmojiMenu } from "./InlineEmojiMenu";
import { SlashMenu } from "./slash-menu/SlashMenu";
import { useSlashMenu } from "./slash-menu/useSlashMenu";
import { EditorToolbar } from "./EditorToolbar";

type Props = {
  value: string;
  onChange: (value: string) => void;
  source: boolean;
  heading: React.ReactNode;
  path?: string;
  rootPath?: string;
  entries?: Entry[];
  onNavigate?: (path: string, kind: "file" | "directory") => void;
  onSave: () => void;
  dirty: boolean;
  saving: boolean;
};

export function NoteEditor({ value, onChange, source, heading, path = "", rootPath = "", entries = [], onNavigate = () => {}, onSave, dirty, saving }: Props) {
  const editorRef = useRef<Editor | null>(null);
  const emoji = useEditorEmoji({ editorRef });
  const slash = useSlashMenu({ editorRef, onEmoji: emoji.openPicker });
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, link: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { cellMinWidth: 120 } }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "Write something…" }),
      Markdown,
    ],
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "editor-prose", "aria-label": "Markdown note editor" },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getMarkdown());
      slash.handleEditorUpdate();
      emoji.update();
    },
  });

  useEffect(() => { editorRef.current = editor; }, [editor]);
  useEffect(() => {
    if (editor && editor.getMarkdown() !== value) {
      editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
    }
  }, [editor, value]);

  const linkedMentionsVisible = useLinkedMentionsVisible();
  const linkedMentions = linkedMentionsVisible && (
    <BacklinksPanel rootPath={rootPath} path={path} entries={entries} onOpen={target => onNavigate(target, "file")} />
  );

  if (source) {
    return <div className="editor-frame"><EditorToolbar editor={editor} source dirty={dirty} saving={saving} onSave={onSave} /><div className="editor-canvas" onKeyDownCapture={emoji.keys}><pre className="markdown-source" tabIndex={0} aria-label="Markdown source">{value}</pre>{linkedMentions}</div></div>;
  }

  return (
    <div className="editor-frame"><EditorToolbar editor={editor} source={false} dirty={dirty} saving={saving} onSave={onSave} /><div className="editor-canvas" onKeyDownCapture={event => { slash.keys(event); emoji.keys(event); }}>
      <div className="note-heading">{heading}</div>
      {editor ? <><EditorContent editor={editor} />{slash.slash && <SlashMenu query={slash.slash.query} selected={slash.selected} keyboardNavigation={slash.slashKeyboardNavigation} position={{ top: slash.slash.top, left: slash.slash.left, maxHeight: slash.slash.maxHeight }} onSelect={slash.insert} onHover={index => { slash.setSlashKeyboardNavigation(false); slash.setSelected(index); }} onScroll={() => slash.setSlashKeyboardNavigation(true)} />}{emoji.menu && !source && <InlineEmojiMenu mode={emoji.menu.mode} query={emoji.menu.query} matches={emoji.matches} selected={emoji.selected} position={{ top: emoji.menu.top, left: emoji.menu.left }} onChoose={emoji.choose} onClose={emoji.close} />}</> : <div>Loading editor…</div>}
      {linkedMentions}
    </div></div>
  );
}
