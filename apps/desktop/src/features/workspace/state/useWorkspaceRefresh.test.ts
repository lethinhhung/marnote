import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { listWorkspace } = vi.hoisted(() => ({ listWorkspace: vi.fn() }));
vi.mock("../../../platform/workspace", () => ({ listWorkspace }));

import { useWorkspaceRefresh } from "./useWorkspaceRefresh";
import type { Entry, WorkspaceTree } from "../workspaceTypes";

const entry = (path: string): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "file",
});

const tree = (overrides: Partial<WorkspaceTree> = {}): WorkspaceTree => ({
  name: "workspace",
  path: "/workspace",
  entries: [],
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  listWorkspace.mockResolvedValue(tree());
});

afterEach(() => {
  vi.useRealTimers();
});

const renderRefresh = (initialTree: WorkspaceTree | null) =>
  renderHook(
    ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), vi.fn()),
    { initialProps: { t: initialTree } },
  );

describe("manual refresh", () => {
  it("does nothing when there is no tree", () => {
    const { result } = renderRefresh(null);
    result.current.refresh();
    expect(listWorkspace).not.toHaveBeenCalled();
  });

  it("replaces the tree when the fetched workspace changed", async () => {
    const next = tree({ entries: [entry("notes/a.md")] });
    listWorkspace.mockResolvedValue(next);
    const setTree = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, setTree, vi.fn()),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      await result.current.refresh();
    });
    const updater = setTree.mock.calls[0][0];
    expect(updater(tree())).toBe(next);
  });

  it("keeps the current tree when the workspace is unchanged", async () => {
    const current = tree({ entries: [entry("notes/a.md")] });
    listWorkspace.mockResolvedValue(current);
    const setTree = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, setTree, vi.fn()),
      { initialProps: { t: current } },
    );
    await act(async () => {
      await result.current.refresh();
    });
    const updater = setTree.mock.calls[0][0];
    expect(updater(current)).toBe(current);
  });

  it("clears the error on a successful refresh", async () => {
    const setError = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), setError),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      await result.current.refresh();
    });
    expect(setError).toHaveBeenCalledWith("");
  });

  it("does not touch the error on a silent refresh", async () => {
    const setError = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), setError),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      await result.current.refresh(true);
    });
    expect(setError).not.toHaveBeenCalled();
  });

  it("sets the error when the fetch fails", async () => {
    listWorkspace.mockRejectedValue(new Error("gone"));
    const setError = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), setError),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      await result.current.refresh();
    });
    expect(setError).toHaveBeenCalledWith("Error: gone");
  });

  it("does not start a second refresh while one is in flight", async () => {
    let resolveFetch!: (value: WorkspaceTree) => void;
    const pending = new Promise<WorkspaceTree>((resolve) => {
      resolveFetch = resolve;
    });
    listWorkspace.mockReturnValue(pending);
    const setTree = vi.fn();
    const { result } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, setTree, vi.fn()),
      { initialProps: { t: tree() } },
    );
    result.current.refresh();
    result.current.refresh();
    expect(listWorkspace).toHaveBeenCalledTimes(1);
    resolveFetch(tree());
    await act(async () => {
      await pending;
    });
  });
});

describe("automatic refresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("refreshes the workspace every 2.5 seconds", async () => {
    const setTree = vi.fn();
    renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, setTree, vi.fn()),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(listWorkspace).toHaveBeenCalledTimes(1);
    expect(listWorkspace).toHaveBeenCalledWith("/workspace");
  });

  it("uses a silent refresh so it does not clear errors", async () => {
    const setError = vi.fn();
    renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), setError),
      { initialProps: { t: tree() } },
    );
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(setError).not.toHaveBeenCalled();
  });

  it("clears the interval when the component unmounts", async () => {
    const { unmount } = renderHook(
      ({ t }: { t: WorkspaceTree | null }) => useWorkspaceRefresh(t, vi.fn(), vi.fn()),
      { initialProps: { t: tree() } },
    );
    unmount();
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(listWorkspace).not.toHaveBeenCalled();
  });
});
