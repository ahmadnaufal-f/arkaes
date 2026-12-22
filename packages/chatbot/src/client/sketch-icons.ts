import { html } from "lit";

/** A friendly, ink-drawn four-point star with a tiny face. */
export const sketchMark = () => html`
  <svg
    viewBox="0 0 24 24"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    stroke-width="1.55"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M12.15 2.1c.42 3.2 1.54 6.32 3.32 7.96 1.54 1.42 4.07 1.66 6.43 1.99-2.48.38-4.93.67-6.46 2.19-1.63 1.62-2.43 4.57-3.27 7.64-.47-2.83-1.32-5.91-3.03-7.6C7.7 12.9 5.2 12.42 2.1 12c3.05-.41 5.55-.78 7.09-2.28 1.69-1.65 2.43-4.74 2.96-7.62Z"
    />
    <!-- A light second pass keeps the silhouette feeling drawn by hand. -->
    <path d="M11.58 2.9c-.38 2.74-1.05 5.13-2.55 6.55M15.8 14.1c-1.37 1.25-2.12 3.24-2.73 5.28" />
    <!-- Tiny eyes and a curved smile. -->
    <path d="M9.45 11.25v.08M14.45 11.05v.08M10.1 13.3c1.05 1.12 2.65 1.17 3.8.12" />
    <path d="M4.6 6.1 3.3 5.3M19.1 18.1l1.1.65" stroke-width="1.2" />
  </svg>
`;

/** A quick, slightly wobbly up-right arrow. */
export const sketchArrow = () => html`
  <svg
    viewBox="0 0 24 24"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M5 19c3.63-3.56 8.14-8.12 13.85-13.83M10.15 5.1l8.78-.03-.02 8.67" />
    <path d="M5.65 18.55c3.9-3.87 7.96-7.94 12.93-12.9" stroke-width="0.8" />
  </svg>
`;

/** A hand-sketched paper plane for the chat send action. */
export const sketchSend = () => html`
  <svg
    viewBox="0 0 24 24"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    stroke-width="1.55"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M21.1 3.15 3.05 10.02c-.72.28-.68 1.32.06 1.55l7.14 2.2 2.21 7.1c.23.74 1.28.78 1.56.06L21.1 3.15Z" />
    <path d="m10.28 13.7 6.91-6.92M10.3 13.72l3.04 7.05M10.28 13.7 3.8 11.7" />
    <path d="m20.2 4.45-2.92 2.92" stroke-width="0.85" />
  </svg>
`;
