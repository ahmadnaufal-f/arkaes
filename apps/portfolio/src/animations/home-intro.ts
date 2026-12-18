import type { SketchRevealController } from "./sketch-reveal";
import {
  decideHomeIntroAt,
  HOME_INTRO_TIMING,
  homeIntroGridFadeMs,
} from "./home-intro-policy";

const SESSION_KEY = "arkaes:home-intro:v1";

type AttemptState = "pending" | "started" | "timeout" | "failed" | "skipped" | "bypassed" | "cancelled";
type AttemptMode = "direct" | "client";

interface HomeIntroAttempt {
  root: HTMLElement;
  mode: AttemptMode;
  startedAt: number;
  state: AttemptState;
  startAllowed?: boolean;
  targetUrl?: string;
  onAdmission?: () => void;
  gridTimer: number;
  deadlineTimer: number;
  fadeTimer: number;
  listeners: AbortController;
  release(outcome: AttemptState, shouldConsume: boolean, fadeGrid?: boolean): void;
}

interface HomeIntroRegistry {
  bootstrapInstalled?: boolean;
  bootstrapExpired?: boolean;
  memoryConsumed?: boolean;
  attempt?: HomeIntroAttempt;
}

declare global {
  interface Window {
    __ARKAES_HOME_INTRO__?: HomeIntroRegistry;
  }
}

export interface ClientHomeIntroNavigation {
  newDocument: Document;
  to: URL | string;
  navigationType?: string;
  signal?: AbortSignal;
}

function getRegistry(): HomeIntroRegistry {
  return (window.__ARKAES_HOME_INTRO__ ??= {});
}

function wasConsumed(): boolean {
  const registry = getRegistry();
  if (registry.memoryConsumed) return true;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function consumeOpportunity(): void {
  const registry = getRegistry();
  registry.memoryConsumed = true;
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Keep the decision for this document when session storage is unavailable.
  }
}

function getEligibility(url: URL): "eligible" | "bypass" {
  if (
    url.pathname.replace(/\/$/, "") !== "" ||
    url.hash ||
    document.visibilityState !== "visible" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    window.matchMedia("(forced-colors: active)").matches ||
    window.matchMedia("print").matches ||
    wasConsumed()
  ) {
    return "bypass";
  }
  return "eligible";
}

function clearGrid(root: HTMLElement): void {
  const grid = root.querySelector<HTMLElement>("[data-home-intro-grid]");
  if (!grid) return;
  grid.removeAttribute("data-visible");
  grid.removeAttribute("data-fading");
  grid.style.removeProperty("--home-intro-grid-fade");
}

function frameIsInViewport(root: HTMLElement, viewportHeight = window.innerHeight): boolean {
  const frame = root.querySelector<HTMLElement>("[data-frame]");
  if (!frame) return false;
  const rect = frame.getBoundingClientRect();
  return rect.top < viewportHeight && rect.bottom > 0;
}

function makeClientAttempt(
  root: HTMLElement,
  navigation: ClientHomeIntroNavigation,
): HomeIntroAttempt {
  const registry = getRegistry();
  const startedAt = performance.now();
  const attempt: HomeIntroAttempt = {
    root,
    mode: "client" as const,
    startedAt,
    state: "pending" as AttemptState,
    startAllowed: false,
    targetUrl: new URL(navigation.to, window.location.href).href,
    gridTimer: 0,
    deadlineTimer: 0,
    fadeTimer: 0,
    listeners: new AbortController(),
    release(outcome: AttemptState, shouldConsume: boolean, fadeGrid = false) {
      if (attempt.state !== "pending") return;
      attempt.state = outcome;
      window.clearTimeout(attempt.gridTimer);
      window.clearTimeout(attempt.deadlineTimer);
      attempt.listeners.abort();
      root.removeAttribute("data-home-intro-pending");
      root.removeAttribute("data-home-intro-arrival");
      if (shouldConsume) consumeOpportunity();

      const grid = root.querySelector<HTMLElement>("[data-home-intro-grid]");
      const fadeMs = homeIntroGridFadeMs(performance.now() - startedAt);
      if (fadeGrid && grid?.hasAttribute("data-visible") && fadeMs > 0) {
        grid.style.setProperty("--home-intro-grid-fade", `${fadeMs}ms`);
        grid.setAttribute("data-fading", "");
        attempt.fadeTimer = window.setTimeout(() => clearGrid(root), fadeMs);
      } else {
        clearGrid(root);
      }

      if (registry.attempt === attempt) registry.attempt = undefined;
    },
  };

  // Register the fallback before applying the pending attribute. This is the
  // route-arrival counterpart to the head bootstrap's parser-time watchdog.
  attempt.deadlineTimer = window.setTimeout(() => {
    const remaining = HOME_INTRO_TIMING.deadlineMs - (performance.now() - startedAt);
    if (remaining > 0) {
      attempt.deadlineTimer = window.setTimeout(
        () => attempt.release("timeout", true, false),
        remaining,
      );
      return;
    }
    attempt.release("timeout", true, false);
  }, HOME_INTRO_TIMING.deadlineMs);
  registry.attempt = attempt;

  const skip = () => attempt.release("skipped", true, false);
  const bypass = () => attempt.release("bypassed", false, false);
  const events = { signal: attempt.listeners.signal, capture: true };
  document.addEventListener("pointerdown", skip, events);
  document.addEventListener("touchstart", skip, events);
  document.addEventListener("wheel", skip, events);
  document.addEventListener("focusin", skip, events);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!document.querySelector("ark-navigation-root[menu-open], ark-chatbot[open], ark-dialog-root[open], dialog[open]")) skip();
    } else if (event.key === "Tab" || event.key.length === 1) skip();
  }, events);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") bypass();
  }, { signal: attempt.listeners.signal });
  window.addEventListener("pagehide", bypass, { signal: attempt.listeners.signal });
  window.addEventListener("scroll", () => {
    if (!frameIsInViewport(root)) skip();
  }, { signal: attempt.listeners.signal, passive: true });

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const forced = window.matchMedia("(forced-colors: active)");
  const print = window.matchMedia("print");
  motion.addEventListener("change", () => { if (motion.matches) bypass(); }, { signal: attempt.listeners.signal });
  forced.addEventListener("change", () => { if (forced.matches) bypass(); }, { signal: attempt.listeners.signal });
  print.addEventListener("change", () => { if (print.matches) bypass(); }, { signal: attempt.listeners.signal });
  navigation.signal?.addEventListener("abort", () => {
    attempt.release("cancelled", false, false);
  }, { once: true, signal: attempt.listeners.signal });

  root.setAttribute("data-home-intro-arrival", "client");
  root.setAttribute("data-home-intro-pending", "");
  attempt.listeners.signal.addEventListener("abort", () => attempt.onAdmission = undefined, { once: true });

  document.addEventListener("astro:after-swap", () => {
    if (attempt.state !== "pending") return;
    if (!frameIsInViewport(root)) {
      attempt.release("bypassed", false, false);
      return;
    }
    attempt.startAllowed = true;
    attempt.onAdmission?.();
    // The first client-rendered paint is the only period in which a pristine
    // image may be held. If the controller is not ready now, expose it before
    // the browser paints and don't surprise the visitor later.
    requestAnimationFrame(() => {
      if (attempt.state === "pending") attempt.release("skipped", true, false);
    });
  }, { once: true, signal: attempt.listeners.signal });

  return attempt;
}

/**
 * Called by BaseLayout for every Astro swap. It tears down the outgoing page's
 * pending layer first, then admits only the first eligible client arrival.
 */
export function prepareClientHomeIntro(event: ClientHomeIntroNavigation): void {
  const registry = getRegistry();
  registry.attempt?.release("cancelled", false, false);
  if (event.signal?.aborted) return;

  const destination = new URL(event.to, window.location.href);
  const root = event.newDocument.querySelector<HTMLElement>("[data-home-intro-root]");
  if (
    !root ||
    event.navigationType === "traverse" ||
    getEligibility(destination) !== "eligible" ||
    root.hasAttribute("data-home-intro-exposed")
  ) {
    return;
  }

  makeClientAttempt(root, event);
}

/**
 * Coordinate a single connected home hero with its existing drawing controller.
 * The parser bootstrap owns early hiding and recovery; this module only admits a
 * ready controller while that concrete root still owns the pending attempt.
 */
export function mountHomeIntro(
  bindingRoot: HTMLElement,
  controller: SketchRevealController,
): () => void {
  const root = bindingRoot.matches("[data-home-intro-root]")
    ? bindingRoot
    : bindingRoot.closest<HTMLElement>("[data-home-intro-root]");
  const registry = getRegistry();
  const attempt = root && registry.attempt?.root === root && registry.attempt.state === "pending"
    ? registry.attempt
    : undefined;
  const lifecycle = new AbortController();
  let readiness: boolean | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let retryTimer = 0;
  let disposed = false;

  const cleanupRetry = () => {
    resizeObserver?.disconnect();
    resizeObserver = undefined;
    window.clearTimeout(retryTimer);
    retryTimer = 0;
  };
  attempt?.listeners.signal.addEventListener("abort", cleanupRetry, { once: true });

  const tryStart = () => {
    if (disposed || !attempt || !root || attempt.state !== "pending" || readiness === undefined) return;
    const elapsed = performance.now() - attempt.startedAt;
    const decision = decideHomeIntroAt(elapsed, readiness);
    if (decision === "timeout") {
      cleanupRetry();
      attempt.release("timeout", true, false);
      return;
    }
    if (!attempt.startAllowed && attempt.mode === "client") return;
    if (!root.isConnected) {
      cleanupRetry();
      attempt.release("cancelled", false, false);
      return;
    }
    if (
      document.visibilityState !== "visible" ||
      getEligibility(new URL(attempt.targetUrl ?? window.location.href)) !== "eligible"
    ) {
      cleanupRetry();
      attempt.release("bypassed", false, false);
      return;
    }
    if (!readiness) {
      cleanupRetry();
      attempt.release("failed", true, false);
      return;
    }

    const frame = root.querySelector<HTMLElement>("[data-frame]");
    if (!frameIsInViewport(root)) {
      cleanupRetry();
      attempt.release("bypassed", false, false);
      return;
    }
    if (!frame || frame.getBoundingClientRect().width < 1) {
      if (typeof ResizeObserver !== "undefined" && frame) {
        resizeObserver ??= new ResizeObserver(() => tryStart());
        resizeObserver.observe(frame);
      } else if (!retryTimer) {
        retryTimer = window.setTimeout(() => {
          retryTimer = 0;
          tryStart();
        }, Math.min(50, Math.max(0, HOME_INTRO_TIMING.deadlineMs - elapsed)));
      }
      return;
    }

    cleanupRetry();
    if (controller.play()) {
      attempt.release("started", true, true);
    } else {
      attempt.release("failed", true, false);
    }
  };

  const manual = () => {
    consumeOpportunity();
    cleanupRetry();
    attempt?.release("skipped", true, false);
  };
  bindingRoot.addEventListener("sketch:manual", manual, { signal: lifecycle.signal, capture: true });

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  motion.addEventListener("change", () => {
    if (motion.matches) {
      cleanupRetry();
      attempt?.release("bypassed", false, false);
      controller.finish();
    }
  }, { signal: lifecycle.signal });

  document.addEventListener("keydown", (event) => {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      document.querySelector("ark-navigation-root[menu-open], ark-chatbot[open], ark-dialog-root[open], dialog[open]")
    ) return;
    const running = !!root?.querySelector("[data-frame][data-running]");
    if (attempt?.state === "pending" || running) {
      event.preventDefault();
      cleanupRetry();
      attempt?.release("skipped", true, false);
      controller.finish();
    }
  }, { signal: lifecycle.signal });

  if (attempt) {
    if (attempt.mode === "direct" && !frameIsInViewport(root!)) {
      attempt.release("bypassed", false, false);
    } else {
      void controller.ready.then((ready) => {
        readiness = ready;
        tryStart();
      }).catch(() => {
        readiness = false;
        tryStart();
      });
      attempt.onAdmission = tryStart;
    }
  }

  return () => {
    if (disposed) return;
    disposed = true;
    lifecycle.abort();
    cleanupRetry();
    if (attempt?.state === "pending") attempt.release("cancelled", false, false);
  };
}
