// @vitest-environment node
import { describe, expect, it } from "vitest";
import { tokens as generatedTokens } from "@arkaes/tokens/generated";
import { loadTokens } from "../tokens";
import { readFile, tokensJsonPath } from "../paths";

interface GeneratedEntry {
  value: string | number;
  type: string;
  tier: string;
  reference?: string;
  description?: string;
}

const jsonPath = tokensJsonPath();
if (!jsonPath) throw new Error("Expected generated @arkaes/tokens/tokens.json");
const generatedJson = JSON.parse(readFile(jsonPath)) as Record<string, GeneratedEntry>;
const mcpTokens = new Map(loadTokens().map((token) => [token.cssProperty, token]));

describe("MCP token values", () => {
  it("matches every generated JSON value and typed TypeScript token", () => {
    for (const [name, entry] of Object.entries(generatedJson)) {
      const cssProperty = `--ark-${name.replaceAll(".", "-")}`;
      const mcpToken = mcpTokens.get(cssProperty);

      expect(generatedTokens[name as keyof typeof generatedTokens]).toBe(entry.value);
      expect(mcpToken, cssProperty).toBeDefined();
      expect(mcpToken).toMatchObject({
        name: cssProperty.replace(/^--ark-/, ""),
        cssProperty,
        value: String(entry.value),
        resolvedValue: String(entry.value),
        type: entry.type,
        description: entry.description ?? null,
      });
    }
  });

  it("keeps alias metadata in JSON and legacy CSS aliases resolvable", () => {
    const colorAlias = generatedJson["color.warm-white"];
    const neutral50 = generatedJson["color.neutral-50"]?.value;
    expect(colorAlias).toMatchObject({
      value: neutral50,
      type: "color",
      tier: "component",
      reference: "{color.neutral-50}",
      description: "Legacy alias used by portfolio/UI components.",
    });

    expect(mcpTokens.get("--ark-color-warm-white")).toMatchObject({
      value: String(neutral50),
      resolvedValue: String(neutral50),
      category: "color",
    });
    expect(mcpTokens.get("--ark-font-size-5xl")).toMatchObject({
      value: "var(--ark-text-4xl)",
      resolvedValue: String(generatedJson["text.4xl"]?.value),
      category: "typography",
      type: null,
      description: null,
    });
  });

  it("classifies generated typography and radius tokens by category", () => {
    expect(mcpTokens.get("--ark-font-sans")).toMatchObject({ category: "typography" });
    expect(mcpTokens.get("--ark-weight-semibold")).toMatchObject({ category: "typography" });
    expect(mcpTokens.get("--ark-radius-md")).toMatchObject({ category: "radius" });
  });
});
