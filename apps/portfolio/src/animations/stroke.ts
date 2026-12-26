// SVG coordinates use the original 418px artboard. Times are in seconds.
export function stroke(start: number, duration: number, d: string, width = 5, opacity = 1) {
  return { start, duration, d, width, opacity };
}

export function shade(start: number, duration: number, d: string, width = 22) {
  return stroke(start, duration, d, width, 0.82);
}

export type Stroke = ReturnType<typeof stroke>;

interface SketchTimeline {
  duration: number;
  pencil: Stroke[];
  shading: Stroke[];
}

// The original project drawings are two-second image masks with no pencil layer.
export type Sketch = Stroke[] | SketchTimeline;

export function timeline(sketch: Sketch): SketchTimeline {
  return Array.isArray(sketch) ? { duration: 2, pencil: [], shading: sketch } : sketch;
}
