import { css, html, svg } from "lit";

const strokes = svg`
  <path pathLength="1" d="M119 9C95 -3 5 2 3 23S99 57 131 33C152 10 88 1 51 4" />
  <path pathLength="1" opacity=".58" d="M38 5C3 8 -16 29 23 40Q76 55 121 38" />
`;

export const pencilOutline = html`
  <svg class="pencil-outline" viewBox="0 0 139 50" preserveAspectRatio="none"
    aria-hidden="true" focusable="false" fill="none" stroke-width="1.25">
    <g class="pencil-rest">${strokes}</g>
    <g class="pencil-trace">${strokes}</g>
  </svg>
`;

export const pencilOutlineStyles = css`
  .pencil-outline {
    display: var(--pencil-outline-display, block);
    height: 100%;
    inset: 0;
    overflow: visible;
    pointer-events: none;
    position: absolute;
    stroke: var(--pencil-outline-color, var(--ark-color-accent));
    transform: scale(1.1, var(--pencil-outline-scale-y, 1.045));
    width: 100%;
  }

  .pencil-trace { opacity: 0; }

  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
    .pencil-control:hover:not(:disabled, [aria-disabled="true"], [aria-busy="true"]) {
      & .pencil-rest {
        opacity: .28;
        transition: opacity var(--ark-duration-fast) var(--ark-ease-standard);
      }
      & .pencil-trace { opacity: 1; }
      & .pencil-trace path {
        animation: ark-pencil-trace 520ms var(--ark-ease-standard) backwards;
        stroke-dasharray: 1;
      }
      & .pencil-trace path + path { animation-delay: 70ms; }
    }

    @keyframes ark-pencil-trace {
      from { stroke-dashoffset: 1; }
      to { stroke-dashoffset: 0; }
    }
  }

  @media (forced-colors: active), print {
    .pencil-outline { display: none; }
  }

  @media (forced-colors: active) {
    :is(a, button).pencil-control { border-color: ButtonText; }
  }
`;
