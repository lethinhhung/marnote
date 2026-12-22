import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./noteTabStorage", () => ({
  persistTabs: vi.fn(),
}));

import { persistTabs } from "./noteTabStorage";
import { resolveDrafts } from "./resolveDrafts";

type ResolveDraftsArgs = Parameters<typeof resolveDrafts>[0];

const save = vi.fn(async (): Promise<boolean> => true);
const setDraft = vi.fn();

function buildArgs(overrides: Partial<ResolveDraftsArgs> = {}): ResolveDraftsArgs {
  return {
    paths: ["notes/a.md"],
    actions: { "notes/a.md": "save" },
    tabs: ["notes/a.md"],
    active: "notes/a.md",
    drafts: { "notes/a.md": "draft content" },
    originals: { "notes/a.md": "original content" },
    dirty: new Set(["notes/a.md"]),
    recent: [],
    save,
    setDraft,
    ...overrides,
  };
}

describe("resolveDrafts", () => {
  beforeEach(() => {
    save.mockClear();
    setDraft.mockClear();
    vi.mocked(persistTabs).mockClear();
    save.mockResolvedValue(true);
  });

  it("returns false when there are no actions", async () => {
    const result = await resolveDrafts(buildArgs({ actions: null }));
    expect(result).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });

  it("saves the draft, updates the original, and clears the dirty flag", async () => {
    const args = buildArgs();
    const result = await resolveDrafts(args);
    expect(result).toBe(true);
    expect(save).toHaveBeenCalledWith("notes/a.md", "draft content", "original content");
    expect(args.originals["notes/a.md"]).toBe("draft content");
    expect(args.dirty.has("notes/a.md")).toBe(false);
    expect(setDraft).not.toHaveBeenCalled();
  });

  it("leaves state unchanged when the save callback fails", async () => {
    save.mockResolvedValue(false);
    const args = buildArgs();
    const result = await resolveDrafts(args);
    expect(result).toBe(false);
    expect(args.originals["notes/a.md"]).toBe("original content");
    expect(args.dirty.has("notes/a.md")).toBe(true);
  });

  it("returns false when the draft or original is missing", async () => {
    const args = buildArgs({ drafts: {} });
    const result = await resolveDrafts(args);
    expect(result).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });

  it("discards the draft, restores the original, and clears the dirty flag", async () => {
    const args = buildArgs({ actions: { "notes/a.md": "discard" } });
    const result = await resolveDrafts(args);
    expect(result).toBe(true);
    expect(args.drafts["notes/a.md"]).toBe("original content");
    expect(args.dirty.has("notes/a.md")).toBe(false);
    expect(setDraft).toHaveBeenCalledWith("original content");
  });

  it("discards a draft with no original by clearing the draft value", async () => {
    const args = buildArgs({ actions: { "notes/a.md": "discard" }, originals: {} });
    const result = await resolveDrafts(args);
    expect(result).toBe(true);
    expect(args.drafts["notes/a.md"]).toBeUndefined();
    expect(args.dirty.has("notes/a.md")).toBe(false);
    expect(setDraft).not.toHaveBeenCalled();
  });

  it("persists tabs after resolving drafts when a tree path is set", async () => {
    await resolveDrafts(buildArgs({ treePath: "workspace" }));
    expect(vi.mocked(persistTabs)).toHaveBeenCalled();
  });

  it("does not persist tabs when no tree path is set", async () => {
    await resolveDrafts(buildArgs());
    expect(vi.mocked(persistTabs)).not.toHaveBeenCalled();
  });
});
