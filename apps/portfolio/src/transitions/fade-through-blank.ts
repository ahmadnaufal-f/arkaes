import type {
  TransitionAnimationPair,
  TransitionDirectionalAnimations,
} from "astro";

// A "fade through blank" page transition: instead of cross-dissolving the two
// pages (where both are partially visible at once), the outgoing page fades
// fully out to the page background first, then the incoming page fades in from
// it. Because both snapshots sit at opacity 0 around the midpoint, the viewer
// briefly sees the blank background — a clean cut rather than a blend.
//
// Keyframes `ark-fade-out` / `ark-fade-in` are defined globally in
// styles/global.css (view-transition pseudo-elements live on the document
// root, so the keyframes must not be scoped).

const animation: TransitionAnimationPair = {
  old: {
    name: "ark-fade-out",
    duration: "200ms",
    easing: "cubic-bezier(0.4, 0, 1, 1)", // ease-in: accelerate to blank
    fillMode: "forwards", // hold at opacity 0 while the new page fades in
  },
  new: {
    name: "ark-fade-in",
    delay: "200ms", // wait for the old page to clear before appearing
    duration: "300ms",
    easing: "cubic-bezier(0, 0, 0.2, 1)", // ease-out: settle in from blank
    fillMode: "backwards", // stay at opacity 0 during the delay
  },
};

// Both directions share the timing. The keyframes read Astro's direction in CSS.
export const fadeThroughBlank: TransitionDirectionalAnimations = {
  forwards: animation,
  backwards: animation,
};
