import { describe, expect, it, vi } from "vitest";
import type { CopyNoteValue, Choice } from "./buildSearchChoices.js";
import { buildSearchChoices } from "./buildSearchChoices.js";
import type { Entry, WorkspaceTree } from "./workspace.js";
import type { SearchResults, SearchFilter } from "./search.js";

const file = (path: string): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "file",
});

const folder = (path: string): Entry => ({
  name: path.split("/").pop() ?? path,
  path,
  kind: "directory",
});

const noteMatch = (entry: Entry, excerpt = "excerpt", score = 100, source: "Title" | "Folder" | "Tag" | "Content" = "Title") =>
  ({ entry, excerpt, score, source });

const matches = (overrides?: Partial<SearchResults>): SearchResults => ({
  notes: [
    noteMatch(file("notes/one.md")),
    noteMatch(file("notes/two.md")),
    noteMatch(file("notes/three.md")),
    noteMatch(file("notes/four.md")),
    noteMatch(file("notes/five.md")),
    noteMatch(file("notes/six.md")),
    noteMatch(file("notes/seven.md")),
  ],
  folders: [folder("notes"), folder("archive"), folder("drafts"), folder("trash")],
  tags: [{ name: "work", count: 3 }, { name: "personal", count: 1 }],
  ...overrides,
});

const emptyFilter: SearchFilter = { text: "", tag: "", folder: "", type: "" };

const tree: WorkspaceTree = { name: "root", path: "", entries: [] };

const baseParams = (overrides?: Record<string, unknown>) => {
  const onSelect = vi.fn((_entry: Entry) => void 0);
  const onCreate = vi.fn((_title: string) => void 0);
  const onCapture = vi.fn();
  const onCopy = vi.fn((_value: CopyNoteValue) => void 0);
  const onTagSelect = vi.fn((_name: string) => void 0);
  const params = {
    matches: matches(),
    trimmed: "",
    createTitle: "",
    parsedQuery: emptyFilter,
    tree,
    currentPath: "notes/one.md",
    onSelect,
    onCreate,
    onCapture,
    onCopy,
    onTagSelect,
    ...(overrides ?? {}),
  };
  return { params, onSelect, onCreate, onCapture, onCopy, onTagSelect };
};

describe("buildSearchChoices", () => {
  it("builds note choices limited to six, each selecting its entry", () => {
    const { params, onSelect } = baseParams();
    const result = buildSearchChoices(params);
    const notes = result.filter((choice): choice is Choice & { type: "note"; entry: Entry } => choice.type === "note");

    expect(notes).toHaveLength(6);
    expect(notes[0]).toMatchObject({
      id: "notes/one.md",
      label: "one.md",
      subtitle: "notes/one.md",
      type: "note",
      entry: file("notes/one.md"),
    });
    notes[0].run();
    expect(onSelect).toHaveBeenCalledWith(file("notes/one.md"));
  });

  it("builds folder choices limited to three", () => {
    const { params, onSelect } = baseParams();
    const result = buildSearchChoices(params);
    const folders = result.filter((choice): choice is Choice & { type: "folder"; entry: Entry } => choice.type === "folder");

    expect(folders).toHaveLength(3);
    expect(folders[0].label).toBe("notes");
    expect(folders[0].subtitle).toBe("notes");
    folders[0].run();
    expect(onSelect).toHaveBeenCalledWith(folder("notes"));
  });

  it("includes capture and copy commands when a tree and current path exist", () => {
    const { params, onCapture, onCopy } = baseParams();
    const result = buildSearchChoices(params);
    const commands = result.filter((choice): choice is Choice & { type: "command" } => choice.type === "command");

    const labels = commands.map((choice) => choice.label);
    expect(labels).toContain("Quick Capture new note…");
    expect(labels).toContain("Copy internal link to note");
    expect(labels).toContain("Copy relative path");
    expect(labels).toContain("Copy full path");

    commands.find((choice) => choice.label === "Quick Capture new note…")?.run();
    expect(onCapture).toHaveBeenCalledTimes(1);

    commands.find((choice) => choice.label === "Copy internal link to note")?.run();
    expect(onCopy).toHaveBeenCalledWith("link");
  });

  it("omits copy commands when there is no current path", () => {
    const { params, onCopy } = baseParams();
    params.currentPath = "";
    const result = buildSearchChoices(params);
    const commands = result.filter((choice): choice is Choice & { type: "command" } => choice.type === "command");

    expect(commands.map((choice) => choice.label)).not.toContain("Copy internal link to note");
    commands.find((choice) => choice.label === "Quick Capture new note…")?.run();
    expect(onCopy).not.toHaveBeenCalled();
  });

  it("filters commands by the trimmed query", () => {
    const { params } = baseParams();
    params.trimmed = "capture";
    const result = buildSearchChoices(params);
    const commands = result.filter((choice): choice is Choice & { type: "command" } => choice.type === "command");

    expect(commands.map((choice) => choice.label)).toEqual(["Quick Capture new note…"]);
    params.trimmed = "copy";
    const copied = buildSearchChoices(params).filter((choice): choice is Choice & { type: "command" } => choice.type === "command");
    expect(copied.map((choice) => choice.label)).toEqual([
      "Copy internal link to note",
      "Copy relative path",
      "Copy full path",
    ]);
  });

  it("builds tag choices limited to six, each selecting its tag", () => {
    const { params, onTagSelect } = baseParams();
    const result = buildSearchChoices(params);
    const tags = result.filter((choice): choice is Choice & { type: "tag" } => choice.type === "tag");

    expect(tags).toHaveLength(2);
    expect(tags[0]).toMatchObject({ id: "tag:work", label: "#work", count: 3, type: "tag" });
    tags[0].run();
    expect(onTagSelect).toHaveBeenCalledWith("work");
  });

  it("shows the create choice when no filter is active and the title is new", () => {
    const { params, onCreate } = baseParams();
    params.createTitle = "New note";
    const result = buildSearchChoices(params);
    const create = result.find((choice): choice is Choice & { type: "create" } => choice.type === "create");

    expect(create).toMatchObject({ id: "create", label: 'Create new note “New note”', type: "create" });
    create?.run();
    expect(onCreate).toHaveBeenCalledWith("New note");
  });

  it.each([
    ["filter.tag set", { tag: "work" }],
    ["filter.folder set", { folder: "notes" }],
    ["filter.type set", { type: "note" }],
  ])("hides the create choice when %s", (_label, filter) => {
    const { params } = baseParams();
    params.createTitle = "New note";
    params.parsedQuery = { ...emptyFilter, ...filter } as SearchFilter;
    const result = buildSearchChoices(params);

    expect(result.find((choice) => choice.type === "create")).toBeUndefined();
  });

  it.each([
    "tag:work",
    "in:notes",
    "type:note",
  ])("hides the create choice for an incomplete filter title %s", (title) => {
    const { params } = baseParams();
    params.createTitle = title;
    const result = buildSearchChoices(params);

    expect(result.find((choice) => choice.type === "create")).toBeUndefined();
  });

  it.each([
    "notes/sub.md",
    "notes\\sub.md",
  ])("hides the create choice when the title contains a path separator: %s", (title) => {
    const { params } = baseParams();
    params.createTitle = title;
    const result = buildSearchChoices(params);

    expect(result.find((choice) => choice.type === "create")).toBeUndefined();
  });

  it("hides the create choice when the title is too long", () => {
    const { params } = baseParams();
    params.createTitle = "a".repeat(100);
    const result = buildSearchChoices(params);

    expect(result.find((choice) => choice.type === "create")).toBeUndefined();
  });

  it("hides the create choice when a note with the same stem already exists", () => {
    const { params } = baseParams();
    params.createTitle = "One";
    const result = buildSearchChoices(params);

    expect(result.find((choice) => choice.type === "create")).toBeUndefined();
  });

  it("omits everything when there are no matches, no tree, and no title", () => {
    const { params } = baseParams({
      matches: { notes: [], folders: [], tags: [] },
      tree: null,
      currentPath: "",
    });
    const result = buildSearchChoices(params);

    expect(result).toEqual([]);
  });
});
