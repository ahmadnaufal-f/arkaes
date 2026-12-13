// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

const manifest = {
  modules: [
    {
      path: "src/primitives/ark-button.ts",
      declarations: [
        {
          kind: "class",
          name: "ArkButton",
          tagName: "ark-button",
          customElement: true,
          attributes: [
            {
              name: "tone",
              fieldName: "tone",
              type: { text: '"neutral" | "danger"' },
              default: '"neutral"',
            },
          ],
          members: [
            {
              kind: "setter",
              name: "loadingPromise",
              attribute: false,
              mcpInput: true,
              type: { text: "Promise<unknown> | undefined" },
            },
            { kind: "getter", name: "output", attribute: false, type: { text: "string" } },
            { kind: "field", name: "_hasMedia", attribute: false, state: true },
            { kind: "field", name: "_flipX", attribute: false },
          ],
        },
      ],
    },
  ],
};

vi.mock("../paths", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../paths")>()),
  manifestPath: () => "fixture/custom-elements.json",
  readFile: () => JSON.stringify(manifest),
}));

import { loadComponents } from "../manifest";

describe("MCP component properties", () => {
  it("preserves HTML attributes, property-only inputs, declared options, and defaults", () => {
    const button = loadComponents().get("ark-button");
    expect(button).toBeDefined();

    const tone = button?.props.find((prop) => prop.name === "tone");
    expect(tone).toMatchObject({
      name: "tone",
      attribute: "tone",
      options: ["neutral", "danger"],
      default: "neutral",
    });

    const loadingPromise = button?.props.find((prop) => prop.name === "loadingPromise");
    expect(loadingPromise).toMatchObject({
      name: "loadingPromise",
      attribute: null,
      type: "Promise<unknown> | undefined",
      default: null,
      required: false,
    });
  });

  it("omits read-only implementation members and Lit state", () => {
    const names = loadComponents().get("ark-button")?.props.map((prop) => prop.name);
    expect(names).toContain("loadingPromise");
    expect(names).not.toContain("output");
    expect(names).not.toContain("_hasMedia");
    expect(names).not.toContain("_flipX");
  });
});
