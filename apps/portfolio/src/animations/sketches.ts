import type { Sketch } from "./stroke";

// Each drawing is a separate lazy chunk named after its WebP in public/sketchbook.
const drawings = import.meta.glob<Sketch>("./sketches/*.ts", { import: "default" });

export function getSketch(name?: string) {
  return drawings[`./sketches/${name}.ts`];
}
