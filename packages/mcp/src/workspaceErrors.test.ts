import { describe, expect, it } from "vitest";
import { WorkspaceError } from "./workspaceErrors.js";

describe("WorkspaceError", () => {
  it("is an Error that carries the supplied message", () => {
    const error = new WorkspaceError("workspace is required");
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("workspace is required");
  });

  it("uses the WorkspaceError name so callers can identify it by type", () => {
    const error = new WorkspaceError("boom");
    expect(error.name).toBe("WorkspaceError");
    expect(error).toBeInstanceOf(WorkspaceError);
  });
});
