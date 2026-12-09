import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { toggleLinkedMentions } from "./linkedMentionsPreference";

const KEY = "marnote-show-linked-mentions";
const EVENT = "marnote-linked-mentions-change";

beforeEach(() => {
  localStorage.removeItem(KEY);
});

afterEach(() => {
  localStorage.removeItem(KEY);
});

describe("toggleLinkedMentions", () => {
  it("flips the stored preference from visible to hidden and back", () => {
    toggleLinkedMentions();
    expect(localStorage.getItem(KEY)).toBe("false");

    toggleLinkedMentions();
    expect(localStorage.getItem(KEY)).toBe("true");
  });

  it("flips a hidden preference back to visible", () => {
    localStorage.setItem(KEY, "false");
    toggleLinkedMentions();
    expect(localStorage.getItem(KEY)).toBe("true");
  });

  it("dispatches the linked-mentions change event", () => {
    const listener = vi.fn();
    window.addEventListener(EVENT, listener);
    try {
      toggleLinkedMentions();
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.any(Event));
    } finally {
      window.removeEventListener(EVENT, listener);
    }
  });
});
