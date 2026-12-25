import { describe, expect, it } from "vitest";
import { excerptQueryFor } from "./searchUtils.js";

describe("excerptQueryFor", () => {
  it("returns the text query when one is set, regardless of source", () => {
    expect(excerptQueryFor({ text: "meeting", tag: "", folder: "", type: "" }, "Title")).toBe("meeting");
    expect(excerptQueryFor({ text: "meeting", tag: "", folder: "", type: "" }, "Tag")).toBe("meeting");
    expect(excerptQueryFor({ text: "meeting", tag: "", folder: "", type: "" }, "Folder")).toBe("meeting");
    expect(excerptQueryFor({ text: "meeting", tag: "", folder: "", type: "" }, "Content")).toBe("meeting");
  });

  it("returns the tag when source is Tag and no text query is set", () => {
    expect(excerptQueryFor({ text: "", tag: "work", folder: "", type: "" }, "Tag")).toBe("work");
  });

  it("returns tag and text combined when source is Tag with both set", () => {
    expect(excerptQueryFor({ text: "meeting", tag: "work", folder: "", type: "" }, "Tag")).toBe("work meeting");
  });

  it("returns the folder when source is Folder and no text query is set", () => {
    expect(excerptQueryFor({ text: "", tag: "", folder: "work", type: "" }, "Folder")).toBe("work");
  });

  it("returns folder and text combined when source is Folder with both set", () => {
    expect(excerptQueryFor({ text: "planning", tag: "", folder: "projects", type: "" }, "Folder")).toBe("projects planning");
  });

  it("returns an empty string when source is Tag but no tag filter is set", () => {
    expect(excerptQueryFor({ text: "", tag: "", folder: "", type: "" }, "Tag")).toBe("");
  });

  it("returns an empty string when source is Folder but no folder filter is set", () => {
    expect(excerptQueryFor({ text: "", tag: "", folder: "", type: "" }, "Folder")).toBe("");
  });

  it("returns an empty string for other sources without a text query", () => {
    expect(excerptQueryFor({ text: "", tag: "", folder: "", type: "" }, "Content")).toBe("");
    expect(excerptQueryFor({ text: "", tag: "", folder: "", type: "" }, undefined)).toBe("");
  });
});
