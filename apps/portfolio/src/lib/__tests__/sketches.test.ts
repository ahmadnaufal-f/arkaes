import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";
import { timeline, type Sketch } from "../../animations/stroke";

const directory = new URL("../../animations/sketches/", import.meta.url);

for (const file of readdirSync(directory).filter((name) => name.endsWith(".ts"))) {
  const slug = file.slice(0, -3);
  test(`${slug} has matching artwork and finishes within the sketch timeline`, async () => {
    assert.ok(existsSync(new URL(`../../../public/sketchbook/${slug}.webp`, import.meta.url)));
    const { default: sketch }: { default: Sketch } = await import(new URL(file, directory).href);
    const { duration: total, pencil, shading } = timeline(sketch);
    assert.equal(total, slug === "portrait" ? 3 : 2);
    assert.ok(shading.length);
    for (const { start, duration, width, opacity, d } of [...pencil, ...shading]) {
      assert.ok(start >= 0 && duration > 0 && start + duration <= total);
      assert.ok(width > 0 && opacity > 0 && opacity <= 1);
      assert.match(d, /^M/);
    }
  });
}

test("the portrait is outlined in fine graphite before shading begins", async () => {
  const { default: portrait } = await import("../../animations/sketches/portrait");
  const { pencil, shading } = portrait;
  assert.ok(pencil.length);
  assert.ok(pencil.every(({ width }) => width <= 2));
  assert.ok(shading.every(({ width }) => width <= 6));
  const lastLine = Math.max(...pencil.map(({ start, duration }) => start + duration));
  assert.ok(lastLine <= Math.min(...shading.map(({ start }) => start)) + Number.EPSILON);
});
