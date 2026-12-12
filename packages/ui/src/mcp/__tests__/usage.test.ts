// @vitest-environment node
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { loadUsage } from "../usage";

vi.mock("../paths", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../paths")>()),
  usageDir: () => fileURLToPath(new URL("../../../usage", import.meta.url)),
}));

describe("MCP usage examples", () => {
  it("returns dialog composition for root and subparts", () => {
    const usage = loadUsage("ark-dialog-root");
    expect(usage).toContain("<ark-dialog-trigger>");
    expect(usage).toContain("<ark-dialog-content>");
    expect(usage).toContain("<ark-dialog-title>");
    expect(loadUsage("ark-dialog-content")).toBe(usage);
  });

  it("returns navigation composition for the root and link", () => {
    const usage = loadUsage("ark-navigation-root");
    expect(usage).toContain("<ark-navigation-root");
    expect(loadUsage("ark-nav-link")).toBe(usage);
  });

  it("keeps standalone examples and omits unknown tags", () => {
    expect(loadUsage("ark-button")).toContain("<ark-button");
    expect(loadUsage("ark-navigation-unknown")).toBeNull();
    expect(loadUsage("../README")).toBeNull();
  });
});
