import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "../../../shared/domain/workspace.js";

vi.mock("./workspaceLinks.js", () => ({
  findWorkspaceLink: vi.fn(),
}));

vi.mock("./linkUrl.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./linkUrl.js")>();
  return {
    ...actual,
    openExternalLink: vi.fn(),
  };
});

import { findWorkspaceLink } from "./workspaceLinks.js";
import { navigateHref } from "./navigateHref.js";
import { openExternalLink } from "./linkUrl.js";

const entries: Entry[] = [
  { name: "note.md", path: "notes/note.md", kind: "file" },
  { name: "research", path: "notes/research", kind: "directory" },
];

const setup = (value: string) => {
  const onNavigate = vi.fn();
  navigateHref({ entries, path: "notes/current.md", onNavigate, value });
  return onNavigate;
};

describe("navigateHref", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("navigates to a workspace note when the link resolves", () => {
    vi.mocked(findWorkspaceLink).mockReturnValue({ name: "note.md", path: "notes/note.md", kind: "file" });
    const onNavigate = setup("note.md");
    expect(onNavigate).toHaveBeenCalledWith("notes/note.md", "file");
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it("navigates to a workspace directory when the link resolves", () => {
    vi.mocked(findWorkspaceLink).mockReturnValue({ name: "research", path: "notes/research", kind: "directory" });
    const onNavigate = setup("research/");
    expect(onNavigate).toHaveBeenCalledWith("notes/research", "directory");
    expect(openExternalLink).not.toHaveBeenCalled();
  });

  it("opens an external URL when no workspace link matches", () => {
    vi.mocked(findWorkspaceLink).mockReturnValue(undefined);
    const onNavigate = setup("https://example.com/article");
    expect(openExternalLink).toHaveBeenCalledWith("https://example.com/article");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("does nothing for a value that is neither a workspace link nor external", () => {
    vi.mocked(findWorkspaceLink).mockReturnValue(undefined);
    const onNavigate = setup("some words");
    expect(openExternalLink).not.toHaveBeenCalled();
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
