import type { ArkButton } from "@arkaes/ui";

const WIDTH = 1536;
const HEIGHT = 1024;
const DURATION = 3550;
const AUTOPLAY_PAINT_WINDOW = 200;

const GUIDE_PATHS = [
  "M26 986L714 986M240 706L249 176M560 3L555 211M157 323L515 341M941 109L942 885M1433 980L1227 981",
  "M255 710L254 387C254 230 394 64 567 64C731 64 858 160 854 354L854 882",
  "M323 680L327 420C331 122 739 36 775 327L775 908",
  "M526 638L526 481C526 366 679 233 774 311M684 87L947 210L946 852",
  "M46 982L71 876Q166 682 574 632Q771 590 518 562M463 958Q391 805 694 697L774 659M476 966L801 918",
  "M73 945Q159 723 508 685L727 626M1059 839L1061 704Q1100 583 1124 721L1127 839M1117 618L1360 736L1368 837",
  "M947 868Q1068 670 946 504M1020 864Q946 670 1200 518M1033 706L1124 479L1324 366M1005 664L953 492L882 436",
  "M546 557L741 558M655 533L667 444L676 535L708 535L666 558L628 534Z",
];
const GRAIN_WINDOWS = [
  [0, .36, 0, 0, 1536, 1024, .13],
  [.16, .48, 228, 40, 875, 475, .82],
  [.29, .48, 200, 332, 562, 713, .95],
  [.31, .52, 770, 168, 970, 891, .85],
  [.41, .7, 0, 554, 817, 1024, .99],
  [.5, .69, 984, 527, 1500, 904, .96],
  [.53, .7, 500, 384, 780, 592, .95],
  [.58, .85, 790, 170, 1536, 613, .94],
  [.65, .85, 858, 502, 1116, 907, .94],
  [.71, .9, 401, 838, 1536, 990, .89],
  [.76, .99, 0, 0, 1536, 1024, 1],
] as const;

type Stroke = {
  time: number;
  x: number;
  y: number;
  endX: number;
  endY: number;
  opacity: number;
  width: number;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function buildStrokes(): Stroke[] {
  const strokes: Stroke[] = [];
  for (const [start, end, x, y, right, bottom, opacity] of GRAIN_WINDOWS) {
    const length = 150;
    const columns = Math.ceil((right - x + 160) / 12);
    const rows = Math.ceil((bottom - y) / length);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const z = Math.sin(3.2 * column + row * 8.36);
        const u = Math.sin(37.7 * column + row * 3.57);
        const left = x - 128 + (row % 2 ? columns - column : column) * 12;
        const top = y + row * length - 25;
        const x0 = left + z * 9;
        const x1 = left + 120 + u * 13;
        const y0 = top + length + 54 + u * 15;
        const y1 = top - 6 + z * 17;
        const reverse = (column + row) % 2 === 0;
        strokes.push({
          time: start + (end - start) * ((row + column / columns) / rows + z * .025),
          x: reverse ? x1 : x0,
          y: reverse ? y1 : y0,
          endX: reverse ? x0 : x1,
          endY: reverse ? y0 : y1,
          opacity,
          width: 13 + u * 4,
        });
      }
    }
  }
  return strokes.sort((a, b) => a.time - b.time);
}

function makeGuidePaths() {
  return GUIDE_PATHS.map((instructions) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", instructions);
    return { path: new Path2D(instructions), length: path.getTotalLength() };
  });
}

let offeredAutoplay = false;

export function bindSketchReveal(root: HTMLElement): (() => void) | undefined {
  const stage = root.querySelector<HTMLElement>("[data-frame]");
  const image = stage?.querySelector("img");
  const output = stage?.querySelector("canvas");
  const button = root.querySelector<ArkButton>("[data-replay]");
  const label = button?.querySelector("span");
  if (!stage || !image || !output || !button || !label || !window.Path2D) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const lifecycle = new AbortController();
  const events = { signal: lifecycle.signal };
  let frame = 0;
  let generation = 0;
  let mask: HTMLCanvasElement | undefined;
  let painted: HTMLCanvasElement | undefined;
  let decoded = false;

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    stage!.removeAttribute("data-running");
    label!.textContent = "Replay sketch";
    if (mask) mask.width = mask.height = 0;
    if (painted) painted.width = painted.height = 0;
    mask = painted = undefined;
    output!.width = output!.height = 0;
  }

  function setupPlayback(width: number, height: number) {
    mask = document.createElement("canvas");
    painted = document.createElement("canvas");
    const layers = [output!, mask, painted].map((layer) => {
      layer.width = width;
      layer.height = height;
      const context = layer.getContext("2d");
      context?.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
      return context;
    });
    return layers;
  }

  function play() {
    stop();
    const { width } = stage!.getBoundingClientRect();
    if (!decoded || motion.matches || document.hidden || width < 1) return;

    const backingWidth = Math.min(WIDTH, Math.round(width * devicePixelRatio));
    const backingHeight = Math.round(backingWidth * HEIGHT / WIDTH);
    const [context, ink, brush] = setupPlayback(backingWidth, backingHeight);
    if (!context || !ink || !brush) {
      stop();
      button!.disabled = true;
      return;
    }

    const guidePaths = makeGuidePaths();
    const strokes = buildStrokes();
    const run = generation;
    let started: number | undefined;
    let cursor = 0;
    brush.lineCap = "round";
    context.strokeStyle = getComputedStyle(root).getPropertyValue("--ark-color-blush-600").trim();
    stage!.setAttribute("data-running", "");
    label!.textContent = "Finish sketch";

    function paint(now: number) {
      if (run !== generation) return;
      started ??= now;
      const progress = (now - started) / DURATION;
      if (progress >= 1 || motion.matches || document.hidden || !root.isConnected) {
        stop();
        return;
      }

      context!.clearRect(0, 0, WIDTH, HEIGHT);
      context!.save();
      context!.lineCap = "round";
      guidePaths.forEach(({ path, length }, index) => {
        const drawn = clamp((progress - index * .037) / .14);
        if (drawn === 0) return;
        context!.globalAlpha = (index === 0 ? .32 : .71) * (1 - clamp((progress - .56) / .42));
        context!.lineWidth = index === 0 ? 1.5 : 2.6;
        context!.setLineDash([length * drawn, length + 5]);
        context!.stroke(path);
      });
      context!.restore();

      while (cursor < strokes.length && strokes[cursor].time <= progress) {
        const stroke = strokes[cursor++];
        brush!.globalAlpha = stroke.opacity;
        brush!.lineWidth = stroke.width;
        brush!.beginPath();
        brush!.moveTo(stroke.x, stroke.y);
        brush!.lineTo(stroke.endX, stroke.endY);
        brush!.stroke();
      }

      ink!.clearRect(0, 0, WIDTH, HEIGHT);
      ink!.drawImage(painted!, 0, 0, WIDTH, HEIGHT);
      if (progress > .87) {
        ink!.globalAlpha = clamp((progress - .87) / .12);
        ink!.fillRect(0, 0, WIDTH, HEIGHT);
        ink!.globalAlpha = 1;
      }
      ink!.globalCompositeOperation = "source-in";
      ink!.drawImage(image!, 0, 0, WIDTH, HEIGHT);
      ink!.globalCompositeOperation = "source-over";
      context!.drawImage(mask!, 0, 0, WIDTH, HEIGHT);
      frame = requestAnimationFrame(paint);
    }

    frame = requestAnimationFrame(paint);
  }

  button.addEventListener("click", () => {
    if (stage.hasAttribute("data-running")) stop();
    else play();
  }, events);
  motion.addEventListener("change", () => {
    stop();
    button.disabled = !decoded || motion.matches;
  }, events);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  }, events);
  window.addEventListener("resize", stop, { ...events, passive: true });
  document.addEventListener("astro:before-swap", stop, events);
  output.addEventListener("contextlost", () => {
    stop();
    button.disabled = true;
  }, events);

  const allowAutoplay = !offeredAutoplay;
  offeredAutoplay = true;
  const initialGeneration = generation;
  void image.decode().then(() => {
    if (events.signal.aborted || !root.isConnected || !output.getContext("2d")) return;
    decoded = true;
    button.disabled = motion.matches;
    const lastPaint = performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
    const top = stage.getBoundingClientRect().top;
    if (
      allowAutoplay &&
      initialGeneration === generation &&
      (lastPaint === undefined || performance.now() - lastPaint < AUTOPLAY_PAINT_WINDOW) &&
      top >= 0 &&
      top < window.innerHeight &&
      !location.hash
    ) play();
  }).catch(() => {
    // Image and alternative text remain available without the optional canvas.
  });

  return () => {
    lifecycle.abort();
    stop();
  };
}
