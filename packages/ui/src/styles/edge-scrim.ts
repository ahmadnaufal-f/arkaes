import { css } from "lit";

/** Shared by the fixed header and bottom actions. Each edge sets its direction. */
export const edgeScrimStyles = css`
  .scrim {
    --_fade-end: transparent min(100%, var(--ark-edge-fade-size, 44px));
    --_fade-tint: color-mix(
      in srgb,
      var(--ark-edge-fade-color, var(--ark-color-blush-900)) var(--ark-edge-fade-strength, 28%),
      transparent
    );
    --_edge-gradient:
      linear-gradient(var(--_fade-direction), var(--_fade-tint), var(--_fade-end)),
      linear-gradient(var(--_fade-direction), var(--ark-edge-fade-bg, var(--ark-color-bg)), var(--_fade-end));

    inset: 0;
    opacity: 0;
    pointer-events: none;
    position: absolute;
    transition: opacity var(--ark-duration-normal) var(--ark-ease-standard);
    z-index: -1;
  }

  @media screen and (forced-colors: none) {
    :host([scrolled]) .scrim {
      opacity: 1;
    }
  }
`;
