import drawing from "./family-hub.svg?raw";

// Read the SVG paths and timing once, without mounting a live mask in each card.
const template = document.createElement("template");
template.innerHTML = drawing;
const strokes = Array.from(template.content.querySelectorAll("path"), (node) => ({
  path: new Path2D(node.getAttribute("d")!),
  length: node.getTotalLength(),
  start: parseFloat(node.style.getPropertyValue("--at")),
  duration: parseFloat(node.style.getPropertyValue("--time")),
  width: Number(node.closest("[stroke-width]")!.getAttribute("stroke-width")),
  opacity: Number(node.closest("[opacity]")?.getAttribute("opacity") ?? 1),
}));

// The artwork is 418px square. Draw only at the resolution the thumbnail needs.
export function drawFamilyHub(image: HTMLImageElement, finish: () => void) {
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
    // Quantize the pencil strokes to 24 fps even on high refresh rate displays.
    const step = Math.floor(t * 24);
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
