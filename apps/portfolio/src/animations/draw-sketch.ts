import type { Stroke } from "./stroke";

function prepare(strokes: Stroke[]) {
  const measure = document.createElementNS("http://www.w3.org/2000/svg", "path");
  return strokes.map(({ d, ...timing }) => {
    measure.setAttribute("d", d);
    return { ...timing, path: new Path2D(d), length: measure.getTotalLength() };
  });
}

// The artwork is 418px square. Draw only at the resolution the thumbnail needs.
export function drawSketch(image: HTMLImageElement, drawing: Stroke[], finish: () => void) {
  const strokes = prepare(drawing);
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
    if (t >= 2 || now - sample > 150) {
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
    for (const stroke of strokes) {
      if (t <= stroke.start) continue;
      const progress = Math.min(1, (t - stroke.start) / stroke.duration);
      const drawn = progress * progress * (3 - 2 * progress);
      ctx.lineWidth = stroke.width;
      ctx.globalAlpha = stroke.opacity;
      ctx.setLineDash(progress < 1 ? [stroke.length * drawn, stroke.length] : []);
      ctx.stroke(stroke.path);
    }
    // Complete the fine texture between strokes before restoring the static image.
    if (t > 1.68) {
      ctx.globalAlpha = (t - 1.68) / .32;
      ctx.fillRect(0, 0, 418, 418);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(image, 0, 0, 418, 418);
    ctx.globalCompositeOperation = "source-over";
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
}
