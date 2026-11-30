import { render } from "@testing-library/react";
import { vi } from "vitest";
import type { Editor } from "@tiptap/react";
import type { Entry } from "../../../shared/domain/workspace";
import { useEditorLinkPreview } from "./useEditorLinkPreview";

export function TestWrapper({ editor, entries, path, goTo, children }: { editor: Editor | null; entries: Entry[]; path: string; goTo: (href: string) => void; children: React.ReactNode }) {
  const linkHover = useEditorLinkPreview({ editor, entries, path, goTo });
  return (
    <div
      onMouseOverCapture={linkHover.onMouseOverCapture}
      onMouseOutCapture={linkHover.onMouseOutCapture}
      onFocusCapture={linkHover.onFocusCapture}
    >
      <div className="editor-prose">{children}</div>
      {linkHover.overlay}
    </div>
  );
}

export function mockRect(overrides: Partial<DOMRect> = {}) {
  return {
    left: 40,
    bottom: 80,
    right: 200,
    top: 60,
    width: 160,
    height: 20,
    x: 40,
    y: 60,
    toJSON: () => ({}),
    ...overrides,
  } as DOMRect;
}

export function setupEditor(overrides: Partial<Editor> = {}) {
  return {
    view: { posAtDOM: vi.fn((_node: Node, offset: number) => offset ? 8 : 4) },
    ...overrides,
  } as unknown as Editor;
}

export function renderPreview({ editor = setupEditor(), entries = [], path = "notes/current.md", goTo = vi.fn(), children }: { editor?: Editor; entries?: Entry[]; path?: string; goTo?: ReturnType<typeof vi.fn>; children: React.ReactNode }) {
  const { unmount } = render(
    <TestWrapper editor={editor} entries={entries} path={path} goTo={goTo}>{children}</TestWrapper>
  );
  return { goTo, unmount };
}
