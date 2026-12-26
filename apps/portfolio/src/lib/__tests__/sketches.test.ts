import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";
import type { Stroke } from "../../animations/stroke";

const directory = new URL("../../animations/sketches/", import.meta.url);

for (const file of readdirSync(directory).filter((name) => name.endsWith(".ts"))) {
  const slug = file.slice(0, -3);
  test(`${slug} has matching artwork and finishes within the sketch timeline`, async () => {
    assert.ok(existsSync(new URL(`../../../public/sketchbook/${slug}.webp`, import.meta.url)));
    const { default: strokes }: { default: Stroke[] } = await import(new URL(file, directory).href);
    assert.ok(strokes.length);
    for (const { start, duration, width, opacity, d } of strokes) {
      assert.ok(start >= 0 && duration > 0 && start + duration <= 2);
      assert.ok(width > 0 && opacity > 0 && opacity <= 1);
      assert.match(d, /^M/);
    }
  });
}
