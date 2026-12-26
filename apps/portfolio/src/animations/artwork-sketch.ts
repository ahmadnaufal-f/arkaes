import { getSketch } from "./sketches";

const loadBudget = 350;

// The shared transition paints the destination image from the first frame.
// Mark its node before it connects so the drawing never hides that image.
const carriedArtwork = new WeakSet<Element>();
document.addEventListener("astro:before-swap", ({ newDocument }) => {
  const visible = new Set<string>();
  for (const sketch of document.querySelectorAll<HTMLElement>("artwork-sketch")) {
    const { top, bottom } = sketch.getBoundingClientRect();
    if (bottom > 0 && top < window.innerHeight) visible.add(sketch.style.viewTransitionName);
  }
  for (const sketch of newDocument.querySelectorAll<HTMLElement>("artwork-sketch")) {
    if (visible.has(sketch.style.viewTransitionName)) carriedArtwork.add(sketch);
  }
});

class ArtworkSketch extends HTMLElement {
  private observer?: IntersectionObserver;
  private stop?: () => void;
  private started = false;
  private motion = matchMedia("(prefers-reduced-motion: reduce)");

  connectedCallback() {
    if (this.started || this.motion.matches || carriedArtwork.has(this)) return;
    if (!window.IntersectionObserver || !window.Path2D) return;
    const image = this.querySelector("img");
    const loadDrawing = getSketch(this.dataset.sketch);
    if (!image || !loadDrawing) return;
    // Keep the original lazy image in flow, including during the animation.
    image.style.opacity = "0";
    this.motion.addEventListener("change", this.finish);
    this.observer = new IntersectionObserver(async (entries, observer) => {
      const entry = entries.at(-1);
      if (!entry || this.observer !== observer) return;
      if (this.started) {
        if (!entry.isIntersecting) this.finish();
        return;
      }
      if (entry.intersectionRatio < 0.15) return;
      this.started = true;
      // Avoid leaving a blank card on a slow connection or a busy main thread.
      const timeout = window.setTimeout(this.finish, loadBudget);
      try {
        const [player, drawing] = await Promise.all([
          import("./draw-sketch"),
          loadDrawing(),
          image.decode(),
        ]);
        if (this.observer !== observer) return;
        if (performance.now() - entry.time > loadBudget) return this.finish();
        this.stop = player.drawSketch(image, drawing, this.finish);
      } catch {
        this.finish();
      } finally {
        window.clearTimeout(timeout);
      }
    }, { threshold: [0, 0.15] });
    this.observer.observe(this);
  }

  private finish = () => {
    this.observer?.disconnect();
    this.observer = undefined;
    this.motion.removeEventListener("change", this.finish);
    this.stop?.();
    this.stop = undefined;
    this.querySelector("img")?.style.removeProperty("opacity");
  };

  disconnectedCallback() {
    this.finish();
  }
}

if (!customElements.get("artwork-sketch")) {
  customElements.define("artwork-sketch", ArtworkSketch);
}
