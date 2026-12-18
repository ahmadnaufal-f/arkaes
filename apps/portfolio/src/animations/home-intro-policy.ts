/**
 * Timings are shared by the deferred coordinator and the parser-time bootstrap
 * through the attributes on HomeIntro.astro's inline script.
 */
export const HOME_INTRO_TIMING = Object.freeze({
  gridDelayMs: 150,
  deadlineMs: 1500,
  maxGridFadeMs: 250,
});

export type HomeIntroDecision = "start" | "wait" | "timeout";

/**
 * Decide admission with the hard deadline taking priority over readiness.
 * This makes a ready callback at exactly 1500 ms deterministic even when the
 * timer callback is queued behind it.
 */
export function decideHomeIntroAt(
  elapsedMs: number,
  ready: boolean,
): HomeIntroDecision {
  if (elapsedMs >= HOME_INTRO_TIMING.deadlineMs) return "timeout";
  return ready ? "start" : "wait";
}

/** A visible grid may fade only for the time left in the original budget. */
export function homeIntroGridFadeMs(elapsedMs: number): number {
  return Math.max(
    0,
    Math.min(
      HOME_INTRO_TIMING.maxGridFadeMs,
      HOME_INTRO_TIMING.deadlineMs - elapsedMs,
    ),
  );
}
