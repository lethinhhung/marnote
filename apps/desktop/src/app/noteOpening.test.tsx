import { act, renderHook } from "@testing-library/react";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { storageKey } from "./noteTabStorage";
import { useNoteTabs } from "./useNoteTabs";

it("opening three formerly empty tabs does not overwrite external changes", async () => {
  const root = mkdtempSync(join(tmpdir(), "marnote-reopen-"));
  vi.useFakeTimers();
  try {
    const paths = ["editor.md", "saving.md", "workspace.md"];
    const tree = { path: root, name: "Specs", entries: paths.map(path => ({ path, name: path, kind: "file" as const })) };
    const cache = Object.fromEntries(paths.map(path => [path, ""]));
    localStorage.setItem(storageKey(root), JSON.stringify({ tabs: paths, recent: [], active: paths[0], drafts: cache, originals: cache, dirty: [] }));
    for (const path of paths) writeFileSync(join(root, path), "", "utf8");
    const save = vi.fn(async (path: string, content: string, expected: string) => {
      if (readFileSync(join(root, path), "utf8") !== expected) return false;
      writeFileSync(join(root, path), content, "utf8");
      return true;
    });
    const { result, rerender } = renderHook(({ path }) => {
      const content = readFileSync(join(root, path), "utf8");
      return useNoteTabs({ tree, note: { path, content }, save, select: vi.fn(), clear: vi.fn(), manual: false, askUnsaved: vi.fn() });
    }, { initialProps: { path: paths[0] } });
    for (const path of paths) writeFileSync(join(root, path), `# Filled ${path}`, "utf8");
    for (const path of paths) {
      rerender({ path });
      await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    }
    expect(paths.map(path => readFileSync(join(root, path), "utf8"))).toEqual(paths.map(path => `# Filled ${path}`));
    expect(save).not.toHaveBeenCalled();
    expect(result.current.draft).toBe("# Filled workspace.md");
  } finally {
    vi.useRealTimers();
    localStorage.clear();
    rmSync(root, { recursive: true, force: true });
  }
});

it("preserves an intentional empty draft and its original until the user accepts the newer version", async () => {
  localStorage.clear();
  vi.useFakeTimers();
  try {
    const path = "editor.md";
    const tree = { path: "/specs", name: "Specs", entries: [{ path, name: path, kind: "file" as const }] };
    let onDisk = "# External edit";
    localStorage.setItem(storageKey(tree.path), JSON.stringify({
      tabs: [path], active: path, drafts: { [path]: "" }, originals: { [path]: "# Original" }, dirty: [path],
    }));
    const save = vi.fn(async (_path: string, value: string, expected: string) => {
      if (onDisk !== expected) return false;
      onDisk = value;
      return true;
    });
    const { result } = renderHook(() => useNoteTabs({
      tree, note: { path, content: "# External edit" }, save, select: vi.fn(), clear: vi.fn(), manual: false, askUnsaved: vi.fn(),
    }));

    expect(result.current.draft).toBe("");
    expect(result.current.dirty).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(path, "", "# Original");
    expect(onDisk).toBe("# External edit");

    act(() => result.current.acceptExternal(onDisk, true));
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(save).toHaveBeenLastCalledWith(path, "", "# External edit");
    expect(onDisk).toBe("");
  } finally {
    vi.useRealTimers();
    localStorage.clear();
  }
});
