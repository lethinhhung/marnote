import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Editor } from "@tiptap/react";
import { mockRect, renderPreview, setupEditor } from "./useEditorLinkPreview.test-utils";

describe("useEditorLinkPreview - actions", () => {
  it("copies link to clipboard", async () => {
    const goTo = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const { unmount } = renderPreview({ goTo, children: <a href="https://example.com" data-testid="copy-link">Example</a> });

    const link = screen.getByTestId("copy-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));
    fireEvent.click(screen.getByRole("button", { name: "Copy address" }));

    expect(writeText).toHaveBeenCalledWith("https://example.com");
    await waitFor(() => expect(screen.getByText("Copied")).toBeInTheDocument());
    unmount();
  });

  it("dispatches edit link event", () => {
    const goTo = vi.fn();
    const dispatchEvent = vi.spyOn(document, "dispatchEvent");
    const { unmount } = renderPreview({ goTo, children: <a href="https://example.com" data-testid="edit-link">Example</a> });

    const link = screen.getByTestId("edit-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    expect(dispatchEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "marnote-edit-link",
        detail: expect.objectContaining({ href: "https://example.com", text: "Example" }),
      })
    );
    unmount();
  });

  it("removes link on unlink click", () => {
    const goTo = vi.fn();
    const chainMock = vi.fn(() => ({
      focus: vi.fn(() => ({
        setTextSelection: vi.fn(() => ({
          unsetLink: vi.fn(() => ({ run: vi.fn() })),
        })),
      })),
    }));
    const editor = setupEditor({ chain: chainMock } as unknown as Partial<Editor>);
    const { unmount } = renderPreview({ goTo, editor, children: <a href="https://example.com" data-testid="unlink-link">Example</a> });

    const link = screen.getByTestId("unlink-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));
    fireEvent.click(screen.getByRole("button", { name: "Remove link" }));

    expect(editor.chain).toHaveBeenCalled();
    unmount();
  });
});
