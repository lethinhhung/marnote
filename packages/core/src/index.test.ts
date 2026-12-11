import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { buildWorkspaceTree, calculateNoteStats, calculateReadingTime, calculateSlashPosition, countCharacters, countWords, emojiForShortcode, emojiShortcodeMap, emojiShortcodes, extractNoteLinks, getWelcomeMessage, isDocumentationPath, matchingEmojiShortcodes, normalizeWorkspacePath, parentPath, isSameOrDescendant, rebasePath, ancestorPaths, resolveNoteLink, type EditorViewLike } from "./index";

describe("getWelcomeMessage", () => {
  it("returns a short introduction to Marnote", () => {
    expect(getWelcomeMessage()).toContain("notes");
  });
});

describe("workspace paths and tree", () => {
  it("normalizes separators and blocks escaping paths", () => {
    expect(normalizeWorkspacePath("notes\\deep/../hello.md")).toBe("notes/hello.md");
    expect(normalizeWorkspacePath("../../secret.md")).toBeNull();
    expect(normalizeWorkspacePath("/absolute.md")).toBeNull();
  });

  it("builds sorted nested directories and recognizes documentation", () => {
    const tree = buildWorkspaceTree([{ path: "z.md" }, { path: "docs/guide.txt" }, { path: "a/child.md" }]);
    expect(tree.map((node) => node.name)).toEqual(["a", "docs", "z.md"]);
    expect(tree[1]?.children[0]?.path).toBe("docs/guide.txt");
    expect(isDocumentationPath("specs/core.txt")).toBe(true);
    expect(isDocumentationPath("src/main.ts")).toBe(false);
  });
});

describe("portable note links", () => {
  it("resolves relative markdown links and rejects unsafe destinations", () => {
    expect(resolveNoteLink("docs/start.md", "../ideas/next#part")).toBe("ideas/next.md");
    expect(resolveNoteLink("start.md", "https://example.com")).toBeNull();
    expect(resolveNoteLink("start.md", "../../outside")).toBeNull();
  });

  it("extracts unique local note links", () => {
    expect(extractNoteLinks("[one](other) [two](other.md) [web](https://example.com)", "start.md"))
      .toEqual(["other.md"]);
  });
});

describe("note statistics", () => {
  describe("countWords", () => {
    it("returns zero for empty or whitespace-only text", () => {
      expect(countWords("")).toBe(0);
      expect(countWords("   ")).toBe(0);
      expect(countWords("\t\n")).toBe(0);
    });

    it("counts words separated by whitespace", () => {
      expect(countWords("hello")).toBe(1);
      expect(countWords("hello world")).toBe(2);
      expect(countWords("one two three")).toBe(3);
    });

    it("collapses multiple whitespace separators and trims edges", () => {
      expect(countWords("  hello   world  ")).toBe(2);
      expect(countWords("a\nb\tc")).toBe(3);
    });
  });

  describe("countCharacters", () => {
    it("returns zero for empty text", () => {
      expect(countCharacters("")).toBe(0);
    });

    it("counts every character including spaces", () => {
      expect(countCharacters("abc")).toBe(3);
      expect(countCharacters("a b")).toBe(3);
      expect(countCharacters("héllo")).toBe(5);
    });
  });

  describe("calculateReadingTime", () => {
    it("returns at least one minute", () => {
      expect(calculateReadingTime(0)).toBe(1);
      expect(calculateReadingTime(1)).toBe(1);
    });

    it("rounds up past each 220-word minute", () => {
      expect(calculateReadingTime(220)).toBe(1);
      expect(calculateReadingTime(221)).toBe(2);
      expect(calculateReadingTime(440)).toBe(2);
      expect(calculateReadingTime(441)).toBe(3);
    });
  });

  describe("calculateNoteStats", () => {
    it("combines word count, character count, line count, and reading time", () => {
      expect(calculateNoteStats("hello world")).toEqual({
        words: 2,
        characters: 11,
        lines: 1,
        readingTimeMinutes: 1,
      });
    });

    it("counts blank lines and a trailing newline", () => {
      expect(calculateNoteStats("first\n\nlast\n").lines).toBe(4);
    });

    it("returns zero stats for empty text", () => {
      expect(calculateNoteStats("")).toEqual({
        words: 0,
        characters: 0,
        lines: 1,
        readingTimeMinutes: 1,
      });
    });
  });

  describe("emoji shortcodes", () => {
    it("returns the emoji for a known shortcode regardless of case", () => {
      expect(emojiForShortcode("smile")).toBe("😄");
      expect(emojiForShortcode("SMILE")).toBe("😄");
      expect(emojiForShortcode("Heart")).toBe("❤️");
    });

    it("returns undefined for an unknown or empty shortcode", () => {
      expect(emojiForShortcode("not-a-shortcode")).toBeUndefined();
      expect(emojiForShortcode("")).toBeUndefined();
    });

    it("exposes the full shortcode list and map", () => {
      expect(emojiShortcodes).toContain("smile");
      expect(emojiShortcodes).toContain("heart");
      expect(emojiShortcodes).toContain("pizza");
      expect(emojiShortcodeMap["heart"]).toBe("❤️");
      expect(emojiShortcodeMap["pizza"]).toBe("🍕");
    });

    it("matches shortcodes case-insensitively and caps results at eight", () => {
      expect(matchingEmojiShortcodes("HEART")).toContain("heart");
      expect(matchingEmojiShortcodes("qt")).toEqual([]);
      expect(matchingEmojiShortcodes("")).toHaveLength(8);
      expect(matchingEmojiShortcodes("a").length).toBeLessThanOrEqual(8);
    });
  });
});

describe("workspace path helpers", () => {
  describe("parentPath", () => {
    it("returns the parent folder of a nested path", () => {
      expect(parentPath("notes/today.md")).toBe("notes");
      expect(parentPath("notes/deep/today.md")).toBe("notes/deep");
    });

    it("returns an empty string for root-level and empty paths", () => {
      expect(parentPath("today.md")).toBe("");
      expect(parentPath("")).toBe("");
    });
  });

  describe("isSameOrDescendant", () => {
    it("returns true when the path equals or is beneath the root", () => {
      expect(isSameOrDescendant("notes", "notes")).toBe(true);
      expect(isSameOrDescendant("notes/today.md", "notes")).toBe(true);
    });

    it("returns false for unrelated or sibling-looking paths", () => {
      expect(isSameOrDescendant("other/today.md", "notes")).toBe(false);
      expect(isSameOrDescendant("notes-old/today.md", "notes")).toBe(false);
    });
  });

  describe("rebasePath", () => {
    it("rebases a descendant path from source to destination root", () => {
      expect(rebasePath("notes/today.md", "notes/today.md", "archive/today.md")).toBe("archive/today.md");
      expect(rebasePath("notes/project/today.md", "notes", "archive")).toBe("archive/project/today.md");
    });

    it("leaves unrelated paths unchanged", () => {
      expect(rebasePath("other/today.md", "notes", "archive")).toBe("other/today.md");
      expect(rebasePath("notes-old/today.md", "notes", "archive")).toBe("notes-old/today.md");
    });
  });

  describe("ancestorPaths", () => {
    it("returns every ancestor folder prefix, excluding the leaf", () => {
      expect(ancestorPaths("notes/deep/today.md")).toEqual(["notes", "notes/deep"]);
      expect(ancestorPaths("a/b/c/d.md")).toEqual(["a", "a/b", "a/b/c"]);
    });

    it("includes the leaf path itself when includeLeaf is true", () => {
      expect(ancestorPaths("notes/today.md", true)).toEqual(["notes", "notes/today.md"]);
      expect(ancestorPaths("a/b/c.md", true)).toEqual(["a", "a/b", "a/b/c.md"]);
    });

    it("returns an empty array for root-level or empty paths", () => {
      expect(ancestorPaths("today.md")).toEqual([]);
      expect(ancestorPaths("")).toEqual([]);
      expect(ancestorPaths("today.md", true)).toEqual(["today.md"]);
    });
  });
});

describe("slash menu positioning", () => {
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;

  beforeEach(() => {
    (globalThis as unknown as { window: { innerHeight: number; innerWidth: number } }).window = {
      innerHeight: 800,
      innerWidth: 1200,
    };
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = originalWindow;
  });

  const editorAt = (top: number, bottom: number, left: number): EditorViewLike =>
    ({ coordsAtPos: () => ({ top, bottom, left }) });

  it("opens the menu below the cursor when more space is below", () => {
    const result = calculateSlashPosition(editorAt(100, 120, 100), 0, 0);
    expect(result.top).toBe(126);
    expect(result.left).toBe(100);
    expect(result.maxHeight).toBe(340);
  });

  it("opens the menu above the cursor when more space is above", () => {
    const result = calculateSlashPosition(editorAt(700, 720, 100), 0, 0);
    expect(result.top).toBe(654);
    expect(result.left).toBe(100);
    expect(result.maxHeight).toBe(340);
  });

  it("clamps maxHeight between 60 and 340 pixels", () => {
    (globalThis as unknown as { window: { innerHeight: number; innerWidth: number } }).window = {
      innerHeight: 100,
      innerWidth: 1200,
    };
    const tight = calculateSlashPosition(editorAt(10, 20, 100), 0, 0);
    expect(tight.maxHeight).toBe(60);
    (globalThis as unknown as { window: { innerHeight: number; innerWidth: number } }).window = {
      innerHeight: 800,
      innerWidth: 1200,
    };
    const spacious = calculateSlashPosition(editorAt(100, 120, 100), 0, 0);
    expect(spacious.maxHeight).toBe(340);
  });

  it("clamps left so the menu does not extend past the window edge", () => {
    (globalThis as unknown as { window: { innerHeight: number; innerWidth: number } }).window = {
      innerHeight: 800,
      innerWidth: 300,
    };
    const result = calculateSlashPosition(editorAt(100, 120, 500), 0, 0);
    expect(result.left).toBe(18);
  });

  it("clamps left to a minimum of 12 pixels", () => {
    (globalThis as unknown as { window: { innerHeight: number; innerWidth: number } }).window = {
      innerHeight: 800,
      innerWidth: 1000,
    };
    const result = calculateSlashPosition(editorAt(100, 120, 5), 0, 0);
    expect(result.left).toBe(12);
  });

  it("grows the menu height with more matches, capped by maxHeight, when opening above", () => {
    const few = calculateSlashPosition(editorAt(700, 720, 100), 0, 0);
    const many = calculateSlashPosition(editorAt(700, 720, 100), 0, 5);
    const capped = calculateSlashPosition(editorAt(700, 720, 100), 0, 100);
    expect(many.top).toBeLessThan(few.top);
    expect(capped.top).toBe(354);
  });
});
