import { describe, expect, it } from "vitest";
import { isQuotaError } from "./quota.js";

describe("isQuotaError", () => {
  it("returns true for a DOMException named QuotaExceededError", () => {
    expect(isQuotaError(new DOMException("quota exceeded", "QuotaExceededError"))).toBe(true);
  });

  it("returns true for a DOMException with quota error code 22", () => {
    const error = new DOMException("storage quota exceeded");
    Object.defineProperty(error, "code", { value: 22, configurable: true });
    expect(isQuotaError(error)).toBe(true);
  });

  it("returns false for a regular Error", () => {
    expect(isQuotaError(new Error("storage quota exceeded"))).toBe(false);
  });

  it("returns false for a DOMException with a different name", () => {
    expect(isQuotaError(new DOMException("not found", "NotFoundError"))).toBe(false);
  });

  it("returns false for non-error values", () => {
    expect(isQuotaError(null)).toBe(false);
    expect(isQuotaError(undefined)).toBe(false);
    expect(isQuotaError("QuotaExceededError")).toBe(false);
    expect(isQuotaError(22)).toBe(false);
  });
});
