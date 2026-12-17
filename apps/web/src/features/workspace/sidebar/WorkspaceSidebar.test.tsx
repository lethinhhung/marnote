import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WorkspaceSidebar } from "./WorkspaceSidebar";

describe("WorkspaceSidebar", () => {
  it("renders the browser storage notice with a typographic apostrophe", () => {
    render(<WorkspaceSidebar
      tree={null} selected="" recent={[]} width={240} collapsed={false} peekOpen={false} trash={[]}
      onListTrash={vi.fn()} onRestoreTrash={vi.fn()} onEmptyTrash={vi.fn()} onDefault={vi.fn()}
      onOpen={vi.fn()} onSelect={vi.fn()} onCreate={vi.fn()} onCreateFolder={vi.fn()}
      onRename={vi.fn()} onDelete={vi.fn()} onMove={vi.fn()} onReorder={vi.fn()}
    />);

    expect(screen.getByText("Workspace data is stored in this browser profile’s site data. You can clear it in your browser’s site data settings.")).toBeInTheDocument();
  });

  it("creates a note in the folder selected from its context menu", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<WorkspaceSidebar
      tree={{ name: "Notes", path: "/", entries: [{ name: "docs", path: "docs", kind: "directory", children: [] }] }}
      selected="" recent={[]} width={240} collapsed={false} peekOpen={false} trash={[]}
      onListTrash={vi.fn()} onRestoreTrash={vi.fn()} onEmptyTrash={vi.fn()} onDefault={vi.fn()}
      onOpen={vi.fn()} onSelect={vi.fn()} onCreate={onCreate} onCreateFolder={vi.fn()}
      onRename={vi.fn()} onDelete={vi.fn()} onMove={vi.fn()} onReorder={vi.fn()}
    />);

    fireEvent.contextMenu(screen.getByRole("button", { name: "docs" }));
    await user.click(screen.getByRole("menuitem", { name: "New note here" }));
    await user.keyboard("{Enter}");

    expect(onCreate).toHaveBeenCalledWith("docs/Untitled.md");
  });
});
