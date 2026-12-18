import type { ArkButton } from "@arkaes/ui";

const WIDTH = 1536;
const HEIGHT = 1024;
const DURATION = 3550;
const AUTOPLAY_PAINT_WINDOW = 200;

// Trace /sketchbook/jakarta-arch.webp in its native 1536 × 1024 coordinates.
// Give each continuous stroke its own interval. Canvas restarts a dash at every moveTo.
const GUIDE_PATHS = [
  // Construction marks.
  [0, .055, "M51 968L579 985", "construction"],
  [.012, .075, "M207 790L245 186", "construction"],
  [.025, .072, "M554 16L554 128", "construction"],
  [.04, .095, "M179 325L347 325", "construction"],
  [.06, .105, "M862 170L863 312", "construction"],
  [.08, .13, "M820 230L897 230", "construction"],

  // Outer arch, inner curve and the far edge of the soffit.
  [.045, .235, "M222 782L223 406C223 214 372 63 554 63C728 63 879 213 880 407L881 840"],
  [.11, .275, "M308 730L309 407C310 266 419 158 553 158C681 158 771 264 770 412L769 854"],
  [.165, .28, "M379 579L380 404C381 293 465 203 580 203C666 203 732 245 759 322"],

  // The two stair parapets and selected tread edges, climbing towards the landing.
  [.155, .265, "M72 891C163 797 319 754 351 673C376 612 386 533 433 530L451 530"],
  [.19, .29, "M109 893C201 803 341 772 375 682C395 631 411 548 450 531"],
  [.205, .31, "M504 903C535 817 699 756 708 664C712 616 687 548 708 531L731 531"],
  [.235, .34, "M534 981L534 903C576 816 738 756 740 662C741 617 717 555 731 531"],
  [.255, .29, "M107 948L503 961"],
  [.27, .305, "M143 918L504 934"],
  [.285, .32, "M203 882L509 898"],
  [.30, .335, "M255 840L540 857"],
  [.315, .35, "M319 793L591 811"],
  [.33, .365, "M367 755L641 766"],
  [.345, .38, "M390 715L686 720"],
  [.36, .395, "M408 677L706 678"],
  [.375, .41, "M420 633L703 633"],
  [.39, .425, "M438 578L700 578"],

  // Receding arcade, then the skyline and Monas in the opening.
  [.29, .365, "M880 577L1422 577L1422 743"],
  [.33, .385, "M895 692C895 575 1019 574 1019 691L1019 805"],
  [.35, .405, "M1047 797L1047 679C1047 586 1144 583 1144 675L1144 781"],
  [.37, .42, "M1168 776L1168 667C1168 589 1249 587 1249 663L1249 767"],
  [.39, .44, "M1270 764L1270 662C1270 589 1337 588 1337 654L1337 754"],
  [.41, .455, "M1354 750L1354 656C1354 591 1408 590 1408 650L1408 744"],
  [.375, .425, "M449 566L471 566V528L483 524L493 528V554L504 551V508L518 503L530 508V550"],
  [.405, .455, "M584 564L597 555L572 541L607 537L644 541L619 555L632 564"],
  [.425, .47, "M600 538L606 471L599 467L608 451L618 467L611 471L616 538"],
  [.445, .48, "M675 551L676 507L695 490L696 549"],

  // The trunk forks above the first bay and spreads across the right pier.
  [.42, .53, "M855 860C906 811 883 737 917 675C948 614 942 573 882 492"],
  [.45, .55, "M987 856C919 806 949 711 979 620C1029 536 1147 470 1271 451"],
  [.48, .57, "M938 623Q1003 502 921 434L869 402"],
  [.50, .59, "M966 574Q1022 530 1021 437L1090 350"],
  [.52, .62, "M1016 550Q1106 451 1235 379L1387 346"],
  [.55, .64, "M1096 518Q1206 442 1302 462L1441 465"],
] as const;

// [start, end, left, top, right, bottom, opacity] in the same coordinate space.
const GRAIN_WINDOWS = [
  [.10, .47, 0, 0, WIDTH, HEIGHT, .06],
  [.18, .41, 213, 38, 854, 355, .82], // crown
  [.26, .46, 215, 232, 381, 777, .95], // left pier
  [.29, .51, 769, 329, 873, 855, .9], // right pier
  [.385, .66, 58, 537, 743, 986, .98], // stairs
  [.45, .69, 890, 572, 1430, 808, .95], // arcade
  [.47, .58, 437, 440, 750, 570, .95], // skyline
  [.55, .76, 860, 408, 1080, 874, .95], // trunk
  [.59, .84, 713, 129, 1516, 557, .94], // canopy and birds
  [.68, .88, 535, 738, 1495, 982, .89], // ground
  [.77, .99, 0, 0, WIDTH, HEIGHT, 1],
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
    // Shorten diagonal strokes on narrow features so the piers don't shade the tree.
    const rows = Math.ceil((bottom - y) / Math.min(150, (right - x) / 2));
    const length = (bottom - y) / rows;
    const slant = length * .7;
    const columns = Math.ceil((right - x + slant) / 12);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const z = Math.sin(3.2 * column + row * 8.36);
        const u = Math.sin(37.7 * column + row * 3.57);
        const left = x - slant + (row % 2 ? columns - column : column) * 12;
        const top = y + row * length;
        const x0 = left + z * 4;
        const x1 = left + slant + u * 6;
        const y0 = top + length + 16 + u * 12;
        const y1 = top - 16 + z * 12;
        const reverse = (column + row) % 2 === 0;
        strokes.push({
          time: start + (end - start) * ((row + column / columns) / rows + z * .025),
          x: reverse ? x1 : x0,
          y: reverse ? y1 : y0,
          endX: reverse ? x0 : x1,
          endY: reverse ? y0 : y1,
          opacity,
          width: 15 + u * 3,
        });
      }
    }
  }
  return strokes.sort((a, b) => a.time - b.time);
}

function makeGuidePaths() {
  return GUIDE_PATHS.map(([start, end, instructions, kind]) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", instructions);
    return { start, end, kind, path: new Path2D(instructions), length: path.getTotalLength() };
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
      const fade = 1 - clamp((progress - .56) / .42);
      guidePaths.forEach(({ start, end, kind, path, length }) => {
        if (progress <= start) return;
        const drawn = clamp((progress - start) / (end - start));
        const construction = kind === "construction";
        context!.globalAlpha = (construction ? .32 : .71) * fade;
        context!.lineWidth = construction ? 1.5 : 2.6;
        context!.setLineDash(drawn === 1 ? [] : [length * drawn, length + 5]);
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
