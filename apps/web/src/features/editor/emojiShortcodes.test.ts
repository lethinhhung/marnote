import { describe, expect, it } from "vitest";
import { emojiForShortcode, matchingEmojiShortcodes } from "./emojiShortcodes";

describe("emoji shortcodes", () => {
  it("converts known names without case sensitivity", () => {
    expect(emojiForShortcode("SMILE")).toBe("😄");
    expect(emojiForShortcode("unknown")).toBeUndefined();
  });

  it("returns every matching picker name", () => {
    expect(matchingEmojiShortcodes("HEA")).toContain("heart");
    expect(matchingEmojiShortcodes("grinning_face")).toContain("grinning_face");
    expect(matchingEmojiShortcodes("")).toHaveLength(8);
    expect(matchingEmojiShortcodes("missing")).toEqual([]);
  });

  describe("result ordering", () => {
    it("ranks shortcodes that start with the query before those that only contain it", () => {
      const result = matchingEmojiShortcodes("hearts");
      expect(result[0]).toBe("hearts");
      expect(result).toContain("smiling_face_with_hearts");
      expect(result.indexOf("hearts")).toBeLessThan(result.indexOf("smiling_face_with_hearts"));
    });
  });
});
