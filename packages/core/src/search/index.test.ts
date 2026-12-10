import { describe, expect, it, vi } from "vitest";
import { loadSearchIndex, updateSearchIndexContent } from "./index.js";
import type { Entry, WorkspaceTree } from "../workspace";

const entry = (overrides: Partial<Entry> = {}): Entry => ({
  name: "Note.md",
  path: "Notes/Note.md",
  kind: "file",
  modifiedMs: 100,
  ...overrides,
});

const tree = (root: string, entries: Entry[] = []): WorkspaceTree => ({ name: root, path: root, entries });

describe("updateSearchIndexContent", () => {
  it("stores content and modifiedMs that loadSearchIndex returns without re-reading", async () => {
    updateSearchIndexContent("stored", "a.md", "cached content", 100);
    const read = vi.fn();
    const results = await loadSearchIndex(tree("stored", [entry({ path: "a.md", modifiedMs: 100 })]), read);
    expect(read).not.toHaveBeenCalled();
    expect(results).toEqual({ "a.md": "cached content" });
  });
});

describe("loadSearchIndex", () => {
  it("reads and returns the content of every markdown note", async () => {
    const read = vi.fn(async (root: string, path: string) => ({ path, content: `content of ${path}`, modifiedMs: 100 }));
    const results = await loadSearchIndex(tree("read-all", [entry({ path: "a.md" }), entry({ path: "b.md" })]), read);
    expect(results).toEqual({ "a.md": "content of a.md", "b.md": "content of b.md" });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("skips notes whose modifiedMs has not changed", async () => {
    updateSearchIndexContent("skip", "a.md", "cached", 100);
    const read = vi.fn();
    const results = await loadSearchIndex(tree("skip", [entry({ path: "a.md", modifiedMs: 100 })]), read);
    expect(read).not.toHaveBeenCalled();
    expect(results).toEqual({ "a.md": "cached" });
  });

  it("stores empty content when a read fails and nothing is cached", async () => {
    const read = vi.fn(async () => {
      throw new Error("unavailable");
    });
    const results = await loadSearchIndex(tree("fail-empty", [entry({ path: "a.md" })]), read);
    expect(results).toEqual({ "a.md": "" });
  });

  it("keeps cached content when a read fails and a cache exists", async () => {
    updateSearchIndexContent("fail-keep", "a.md", "cached", 100);
    const read = vi.fn(async () => {
      throw new Error("unavailable");
    });
    const results = await loadSearchIndex(tree("fail-keep", [entry({ path: "a.md", modifiedMs: 200 })]), read);
    expect(read).toHaveBeenCalledTimes(1);
    expect(results).toEqual({ "a.md": "cached" });
  });

  it("removes cached entries that are no longer in the tree", async () => {
    updateSearchIndexContent("prune", "a.md", "old", 100);
    updateSearchIndexContent("prune", "b.md", "old", 100);
    const read = vi.fn(async (root: string, path: string) => ({ path, content: `new ${path}`, modifiedMs: 200 }));
    const results = await loadSearchIndex(tree("prune", [entry({ path: "b.md", modifiedMs: 200 })]), read);
    expect(results).toEqual({ "b.md": "new b.md" });
    expect(results).not.toHaveProperty("a.md");
  });

  it("keeps separate indexes per workspace root", async () => {
    updateSearchIndexContent("scope-a", "a.md", "content-a", 100);
    updateSearchIndexContent("scope-b", "a.md", "content-b", 100);
    const read = vi.fn();
    expect(await loadSearchIndex(tree("scope-a", [entry({ path: "a.md", modifiedMs: 100 })]), read)).toEqual({
      "a.md": "content-a",
    });
    expect(await loadSearchIndex(tree("scope-b", [entry({ path: "a.md", modifiedMs: 100 })]), read)).toEqual({
      "a.md": "content-b",
    });
    expect(read).not.toHaveBeenCalled();
  });

  it("only reads markdown entries", async () => {
    const read = vi.fn();
    await loadSearchIndex(
      tree("md-only", [entry({ path: "a.md" }), entry({ path: "b.txt", kind: "file" })]),
      read,
    );
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith("md-only", "a.md");
  });

  it("retries a failed read on subsequent calls with the same modifiedMs", async () => {
    let fail = true;
    const read = vi.fn(async () => {
      if (fail) throw new Error("unavailable");
      return { path: "a.md", content: "success", modifiedMs: 100 };
    });
    const entries = [entry({ path: "a.md", modifiedMs: 100 })];

    const first = await loadSearchIndex(tree("retry", entries), read);
    expect(first).toEqual({ "a.md": "" });
    expect(read).toHaveBeenCalledTimes(1);

    fail = false;
    const second = await loadSearchIndex(tree("retry", entries), read);
    expect(second).toEqual({ "a.md": "success" });
    expect(read).toHaveBeenCalledTimes(2);
  });
});
