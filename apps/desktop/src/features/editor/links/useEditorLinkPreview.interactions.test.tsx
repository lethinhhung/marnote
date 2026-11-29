import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Entry } from "../../../shared/domain/workspace";
import { mockRect, renderPreview } from "./useEditorLinkPreview.test-utils";

describe("useEditorLinkPreview - workspace links and actions", () => {
  it("shows workspace link preview for note entry", () => {
    const goTo = vi.fn();
    const entries: Entry[] = [
      { name: "Note.md", path: "Note.md", kind: "file" },
      { name: "Folder", path: "Folder", kind: "directory" },
    ];
    const { unmount } = renderPreview({ goTo, entries, children: <a href="Note.md" data-testid="note-link">Note</a> });

    const link = screen.getByTestId("note-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));

    expect(screen.getByText("Note · Note.md")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open link" }));
    expect(goTo).toHaveBeenCalledWith("Note.md");
    unmount();
  });

  it("shows workspace link preview for folder entry", () => {
    const goTo = vi.fn();
    const entries: Entry[] = [{ name: "Folder", path: "Folder", kind: "directory" }];
    const { unmount } = renderPreview({ goTo, entries, children: <a href="Folder" data-testid="folder-link">Folder</a> });

    const link = screen.getByTestId("folder-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));

    expect(screen.getByText("Folder · Folder")).toBeInTheDocument();
    unmount();
  });

  it("shows unavailable status for missing workspace link", () => {
    const goTo = vi.fn();
    const { unmount } = renderPreview({ goTo, children: <a href="Missing.md" data-testid="missing-link">Missing</a> });

    const link = screen.getByTestId("missing-link");
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(mockRect());

    act(() => fireEvent.mouseOver(link));

    expect(screen.getByText("Unavailable · notes/Missing.md")).toBeInTheDocument();
    const openButton = screen.getByRole("button", { name: "Open link" });
    expect(openButton).toBeDisabled();
    expect(openButton).toHaveTextContent("Unavailable");
    unmount();
  });
});
