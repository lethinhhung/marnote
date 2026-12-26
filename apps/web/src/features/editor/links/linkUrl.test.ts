import { beforeEach, describe, expect, it, vi } from "vitest";

import { openExternalLink } from "./linkUrl";

describe("openExternalLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens a normalized external URL in a protected browser tab", async () => {
    const browserOpen = vi.spyOn(window, "open").mockImplementation(() => null);

    await openExternalLink(" example.com/docs ");

    expect(browserOpen).toHaveBeenCalledWith("https://example.com/docs", "_blank", "noopener,noreferrer");
    browserOpen.mockRestore();
  });

  it("preserves an explicit scheme when opening the link", async () => {
    const browserOpen = vi.spyOn(window, "open").mockImplementation(() => null);

    await openExternalLink("mailto:hello@example.com");

    expect(browserOpen).toHaveBeenCalledWith("mailto:hello@example.com", "_blank", "noopener,noreferrer");
    browserOpen.mockRestore();
  });
});
