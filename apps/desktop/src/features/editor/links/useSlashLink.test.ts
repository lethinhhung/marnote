import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "../../../shared/domain/workspace";
const { openExternalLink, isExternalUrl, normalizeLinkUrl } = vi.hoisted(() => {
  const domain = /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i;
  const domainWithPath = /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?[/?#]/i;
  const isExternalUrl = (value: string) => /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith("//");
  const normalizeLinkUrl = (value: string) => {
    const href = value.trim();
    if (isExternalUrl(href) || href.startsWith("/")) return href;
    if (domainWithPath.test(href)) return `https://${href}`;
    if (href.startsWith("./") || href.startsWith("../") || href.endsWith("/") || /(?:^|\/)\.{0,2}[^/]*\.md(?:[?#].*)?$/i.test(href)) return href;
    if (domain.test(href)) return `https://${href}`;
    return href;
  };
  return { openExternalLink: vi.fn(), isExternalUrl, normalizeLinkUrl, domain };
});
vi.mock("./linkUrl", () => ({ isExternalUrl, normalizeLinkUrl, openExternalLink }));
import { navigateHref } from "./useSlashLink";

const entries: Entry[] = [
  { name: "Note.md", path: "Note.md", kind: "file" },
  { name: "Folder", path: "Folder", kind: "directory" },
  { name: "SubNote.md", path: "Folder/SubNote.md", kind: "file" },
];

describe("useSlashLink.navigateHref", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("resolves relative workspace link to root note entry", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "Note.md" });
    expect(onNavigate).toHaveBeenCalledWith("Note.md", "file");
  });

  it("resolves relative workspace link to folder entry", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "Folder" });
    expect(onNavigate).toHaveBeenCalledWith("Folder", "directory");
  });

  it("resolves relative workspace link to nested note entry", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "Folder/SubNote.md" });
    expect(onNavigate).toHaveBeenCalledWith("Folder/SubNote.md", "file");
  });

  it("resolves absolute workspace link starting with slash", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "/Note.md" });
    expect(onNavigate).toHaveBeenCalledWith("Note.md", "file");
  });

  it("falls back to external link for unknown workspace href", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "https://example.com" });
    expect(openExternalLink).toHaveBeenCalledWith("https://example.com");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("falls back to external link for mailto scheme", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "mailto:test@example.com" });
    expect(openExternalLink).toHaveBeenCalledWith("mailto:test@example.com");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("does not navigate for bare markdown filename that is not a workspace link", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "unknown.md" });
    expect(openExternalLink).not.toHaveBeenCalled();
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("opens external link for domain-like URL with .md path", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "example.com/path.md" });
    expect(openExternalLink).toHaveBeenCalledWith("https://example.com/path.md");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("opens external link for www domain with .md path", () => {
    const onNavigate = vi.fn();
    navigateHref({ entries, path: "notes/current.md", onNavigate, value: "www.example.com/docs/page.md" });
    expect(openExternalLink).toHaveBeenCalledWith("https://www.example.com/docs/page.md");
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
