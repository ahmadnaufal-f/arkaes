import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { selectedWork } from "../../data/selected-work.ts";

test("selected work is ordered, unique, and resolves to existing entries and sketches", () => {
  assert.deepEqual(
    selectedWork.map(({ collection, slug }) => [collection, slug]),
    [
      ["caseStudies", "virtual-home"],
      ["caseStudies", "find-ios"],
      ["projects", "oneux-lab-design-system"],
    ],
  );

  assert.equal(new Set(selectedWork.map(({ slug }) => slug)).size, selectedWork.length);
  for (const { collection, slug, visual } of selectedWork) {
    const directory = collection === "projects" ? "projects" : "case-studies";
    assert.ok(existsSync(new URL(`../../content/${directory}/${slug}.md`, import.meta.url)));
    assert.ok(existsSync(new URL(`../../../public/sketchbook/${visual}.webp`, import.meta.url)));
  }
});
