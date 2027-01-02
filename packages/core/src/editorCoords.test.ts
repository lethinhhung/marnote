import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { calculateSlashPosition } from "./editorCoords.js";

const editorAt = (top: number, bottom: number, left: number) => ({
  coordsAtPos: () => ({ top, bottom, left }),
});

describe("calculateSlashPosition", () => {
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
