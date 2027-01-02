import { describe, expect, it } from "vitest";
import {
  emojiForShortcode,
  emojiShortcodeMap,
  emojiShortcodes,
  matchingEmojiShortcodes,
} from "./emoji.js";

describe("emojiForShortcode", () => {
  it("returns the emoji for a known shortcode", () => {
    expect(emojiForShortcode("smile")).toBe("😄");
    expect(emojiForShortcode("rocket")).toBe("🚀");
    expect(emojiForShortcode("heart")).toBe("❤️");
  });

  it("is case-insensitive", () => {
    expect(emojiForShortcode("SMILE")).toBe("😄");
    expect(emojiForShortcode("Smile")).toBe("😄");
    expect(emojiForShortcode("ROCKET")).toBe("🚀");
  });

  it("returns undefined for an unknown or empty shortcode", () => {
    expect(emojiForShortcode("not-an-emoji")).toBeUndefined();
    expect(emojiForShortcode("")).toBeUndefined();
  });
});

describe("matchingEmojiShortcodes", () => {
  it("filters shortcodes by substring query case-insensitively", () => {
    expect(matchingEmojiShortcodes("ro")).toContain("rocket");
    expect(matchingEmojiShortcodes("RO")).toContain("rocket");
    expect(matchingEmojiShortcodes("cat")).toEqual(["cat"]);
    expect(matchingEmojiShortcodes("zzz")).toEqual([]);
  });

  it("caps results at eight", () => {
    expect(matchingEmojiShortcodes("").length).toBe(8);
  });
});

describe("emojiShortcodes and emojiShortcodeMap", () => {
  it("exposes the full shortcode list and map", () => {
    expect(emojiShortcodes).toContain("smile");
    expect(emojiShortcodes).toContain("heart");
    expect(emojiShortcodes).toContain("pizza");
    expect(emojiShortcodeMap["heart"]).toBe("❤️");
    expect(emojiShortcodeMap["pizza"]).toBe("🍕");
  });
});
