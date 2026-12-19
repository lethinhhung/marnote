import { describe, expect, it } from "vitest";
import {
  calculateNoteStats,
  calculateReadingTime,
  countCharacters,
  countWords,
} from "./noteStats.js";

describe("countWords", () => {
  it("returns zero for empty or whitespace-only text", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   ")).toBe(0);
    expect(countWords("\t\n")).toBe(0);
  });

  it("counts a single word", () => {
    expect(countWords("hello")).toBe(1);
  });

  it("counts multiple words separated by any whitespace", () => {
    expect(countWords("hello world")).toBe(2);
    expect(countWords("one  two   three")).toBe(3);
    expect(countWords("a\nb\tc")).toBe(3);
  });
});

describe("countCharacters", () => {
  it("returns zero for empty text", () => {
    expect(countCharacters("")).toBe(0);
  });

  it("counts all characters including whitespace and newlines", () => {
    expect(countCharacters("hi")).toBe(2);
    expect(countCharacters("a b")).toBe(3);
    expect(countCharacters("a\nb")).toBe(3);
  });
});

describe("calculateReadingTime", () => {
  it("never returns less than one minute", () => {
    expect(calculateReadingTime(0)).toBe(1);
    expect(calculateReadingTime(1)).toBe(1);
  });

  it("returns one minute up to 220 words", () => {
    expect(calculateReadingTime(220)).toBe(1);
  });

  it("returns two minutes once over 220 words", () => {
    expect(calculateReadingTime(221)).toBe(2);
    expect(calculateReadingTime(440)).toBe(2);
  });
});

describe("calculateNoteStats", () => {
  it("computes all stats for a multi-line note", () => {
    const stats = calculateNoteStats("hello world\nsecond line");
    expect(stats).toEqual({
      words: 4,
      characters: 23,
      lines: 2,
      readingTimeMinutes: 1,
    });
  });

  it("returns zero words and one minute reading time for empty text", () => {
    const stats = calculateNoteStats("");
    expect(stats.words).toBe(0);
    expect(stats.readingTimeMinutes).toBe(1);
    expect(stats.lines).toBe(1);
  });
});
