import { describe, expect, it } from "vitest";
import { normalizePath } from "./path.js";

describe("normalizePath", () => {
  it("converts backslashes to forward slashes", () => {
    expect(normalizePath("notes\\deep.md")).toBe("notes/deep.md");
  });

  it("collapses repeated slashes", () => {
    expect(normalizePath("notes//deep///file.md")).toBe("notes/deep/file.md");
  });

  it("strips a leading slash", () => {
    expect(normalizePath("/notes/deep.md")).toBe("notes/deep.md");
  });

  it("strips a trailing slash", () => {
    expect(normalizePath("notes/deep/")).toBe("notes/deep");
  });

  it("strips both leading and trailing slashes", () => {
    expect(normalizePath("/notes/deep/")).toBe("notes/deep");
  });

  it("leaves an already-normalized path unchanged", () => {
    expect(normalizePath("notes/deep.md")).toBe("notes/deep.md");
  });

  it("returns an empty string for empty or root-only input", () => {
    expect(normalizePath("")).toBe("");
    expect(normalizePath("/")).toBe("");
  });
});
