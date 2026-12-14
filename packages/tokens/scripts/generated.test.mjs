import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { colors, radius, space, typography } from "../dist/index.js";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const generated = await readJson("../src/generated/tokens.json");
const generatedCss = await readFile(new URL("../src/styles/tokens.generated.css", import.meta.url), "utf8");
const generatedTs = await readFile(new URL("../src/generated/tokens.ts", import.meta.url), "utf8");

const cssProperties = new Map(
  [...generatedCss.matchAll(/(--ark-[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((match) => [
    match[1],
    match[2].trim(),
  ]),
);

test("generated CSS, JSON, and TypeScript contain the same DTCG tokens", () => {
  const flatTs = /export const tokens = (\{[\s\S]*?\}) as const;/.exec(generatedTs);
  assert.ok(flatTs?.[1], "generated TypeScript contains a flat token object");

  const jsonValues = Object.fromEntries(
    Object.entries(generated).map(([name, entry]) => [name, entry.value]),
  );
  assert.deepEqual(JSON.parse(flatTs[1].replace(/,(\s*})$/, "$1")), jsonValues);

  const expectedCssNames = Object.keys(generated)
    .map((name) => `--ark-${name.replaceAll(".", "-")}`)
    .sort();
  assert.deepEqual([...cssProperties.keys()].sort(), expectedCssNames);

  for (const [name, entry] of Object.entries(generated)) {
    const cssName = `--ark-${name.replaceAll(".", "-")}`;
    const expectedValue = entry.reference
      ? entry.reference.replace(/\{([^}]+)\}/g, (_match, reference) =>
          `var(--ark-${reference.replaceAll(".", "-")})`,
        )
      : String(entry.value);

    assert.equal(cssProperties.get(cssName), expectedValue, `${cssName} keeps its authored references`);
    assert.equal(typeof entry.type, "string", `${name} keeps its DTCG type`);
    assert.equal(typeof entry.tier, "string", `${name} keeps its source tier`);
    assert.equal(typeof entry.description, "string", `${name} keeps its description`);
  }
});

test("compiled grouped exports remain compatible views of the flat tokens", () => {
  const groupFrom = (prefix) =>
    Object.fromEntries(
      Object.entries(generated)
        .filter(([name]) => name.startsWith(`${prefix}.`))
        .map(([name, entry]) => [name.slice(prefix.length + 1), entry.value]),
    );

  assert.deepEqual(colors, groupFrom("color"));
  assert.deepEqual(space, groupFrom("space"));
  assert.deepEqual(radius, groupFrom("radius"));

  const typographyGroups = {
    fontFamily: "font",
    size: "text",
    lineHeight: "leading",
    tracking: "tracking",
    measure: "measure",
    weight: "weight",
  };
  for (const [group, prefix] of Object.entries(typographyGroups)) {
    assert.deepEqual(
      typography[group],
      Object.fromEntries(
        Object.entries(generated)
          .filter(([name]) => name.startsWith(`${prefix}.`))
          .map(([name, entry]) => [name.slice(prefix.length + 1), entry.value]),
      ),
      `${group} keeps the generated ${prefix} values`,
    );
  }
});

test("intentional aliases and shipped typography values stay stable", async () => {
  const alias = generated["color.warm-white"];
  assert.equal(alias.value, generated["color.neutral-50"].value);
  assert.equal(alias.reference, "{color.neutral-50}");
  assert.equal(alias.tier, "component");
  assert.match(cssProperties.get("--ark-color-warm-white"), /var\(--ark-color-neutral-50\)/);

  assert.equal(typography.fontFamily.sans,
    '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif');
  assert.equal(radius.md, "0.875rem");

  const handAuthoredCss = await readFile(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
  assert.match(handAuthoredCss, /--ark-font-size-5xl:\s*var\(--ark-text-4xl\)/);
  assert.match(handAuthoredCss, /--ark-line-height-loose:\s*var\(--ark-leading-relaxed\)/);
});
