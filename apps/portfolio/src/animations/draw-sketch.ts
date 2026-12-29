import { timeline, type Sketch, type Stroke } from "./stroke";

function prepare(strokes: Stroke[]) {
  const measure = document.createElementNS("http://www.w3.org/2000/svg", "path");
  return strokes.map(({ d, ...timing }) => {
    measure.setAttribute("d", d);
    return { ...timing, path: new Path2D(d), length: measure.getTotalLength() };
  });
}

function trace(
  ctx: CanvasRenderingContext2D,
  strokes: ReturnType<typeof prepare>,
  time: number,
  opacity = 1,
) {
  for (const stroke of strokes) {
    if (time <= stroke.start) continue;
    const progress = Math.min(1, (time - stroke.start) / stroke.duration);
    const drawn = progress * progress * (3 - 2 * progress);
    ctx.lineWidth = stroke.width;
    ctx.globalAlpha = stroke.opacity * opacity;
    ctx.setLineDash(progress < 1 ? [stroke.length * drawn, stroke.length] : []);
    ctx.stroke(stroke.path);
  }
}

// The artwork is 418px square. Draw only at the resolution the thumbnail needs.
export function drawSketch(image: HTMLImageElement, drawing: Sketch, finish: () => void) {
  const { duration, pencil, shading } = timeline(drawing);
  const lines = prepare(pencil);
  const mask = prepare(shading);
  const shadingStart = Math.min(...shading.map((stroke) => stroke.start));
  const canvas = document.createElement("canvas");
  const size = Math.min(image.clientWidth, image.clientHeight) * devicePixelRatio;
  canvas.width = canvas.height = Math.min(418, Math.ceil(size));
  const context = canvas.getContext("2d");
  if (!context || !canvas.width) {
    finish();
    return;
  }
  const ctx = context;
  ctx.scale(canvas.width / 418, canvas.width / 418);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#483f36";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain";
  image.after(canvas);

  let frame = 0;
  let last = -1;
  const start = performance.now();
  let sample = start;
  let frames = 0;
  function tick(now: number) {
    const t = (now - start) / 1000;
    // If the browser cannot deliver three frames in 150ms, give scrolling priority.
    if (t >= duration || now - sample > 150) {
      finish();
      return;
    }
    if (++frames === 3) {
      sample = now;
      frames = 0;
    }
    frame = requestAnimationFrame(tick);
    // Align concurrent cards to the same 24 fps repaint schedule.
    const step = Math.floor(now * 24 / 1000);
    if (step === last) return;
    last = step;

    ctx.clearRect(0, 0, 418, 418);
    const finishBlend = Math.max(0, 1 - (duration - t) / .32);
    if (t >= shadingStart) {
      trace(ctx, mask, t);
      if (finishBlend > 0) {
        ctx.globalAlpha = finishBlend;
        ctx.fillRect(0, 0, 418, 418);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(image, 0, 0, 418, 418);
      ctx.globalCompositeOperation = "source-over";
    }
    // Keep graphite independent of the image mask until the WebP takes over.
    if (lines.length) trace(ctx, lines, t, .86 * (1 - finishBlend));
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
}
