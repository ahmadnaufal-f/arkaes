import { css } from "lit";

export const sketchbookStyles = css`
  :host([variant="sketchbook"]) {
    --rule: var(--sketch-rule, var(--ark-color-border));
    --paper: var(--ark-color-bg) var(--sketch-grain, none) repeat;
    --chatbot-width: min(400px, calc(100vw - 2rem));
    --chatbot-height: min(540px, calc(100dvh - 3rem));

    .launcher, .panel {
      background: var(--paper);
      border-color: var(--rule);
    }
    .launcher::before {
      content: none;
    }
    .launcher__label {
      font: 600 1.35rem/1 var(--ark-font-hand, cursive);
      letter-spacing: normal;
      position: relative;
    }
    .launcher__label::after {
      background: currentColor;
      bottom: -3px;
      clip-path: polygon(0 65%, 38% 0, 100% 35%, 75% 55%, 44% 47%, 4% 100%);
      content: "";
      height: 4px;
      inset-inline: 0;
      position: absolute;
      transform: scaleX(0);
      transform-origin: left;
    }
    .launcher:is(:hover, :focus-visible) .launcher__label::after {
      transform: scaleX(1);
    }
    .avatar, .launcher:hover .avatar {
      background: transparent;
      border: 0;
      color: var(--ark-color-accent-strong);
    }
    .panel {
      border-radius: 4px;
      box-shadow: 0 8px 30px color-mix(in srgb, var(--ark-color-text) 12%, transparent);
      color: var(--ark-color-text);
    }
    .header {
      background: transparent;
      border-color: var(--rule);
      padding-inline: 1.125rem;
    }
    .header__title {
      font-size: 1.8rem;
      font-style: italic;
      letter-spacing: -.03em;
      line-height: 1.05;
    }
    .header__tagline {
      font: .7rem/1.6 var(--ark-font-mono, monospace);
    }
    .icon-button {
      height: 2.5rem;
      width: 2.5rem;
    }
    .log {
      gap: 1.25rem;
      padding: 1.375rem;
      overscroll-behavior: contain;
    }
    .row--assistant {
      align-items: flex-start;
      max-width: 100%;
    }
    .bubble--assistant {
      background: transparent;
      border: 0;
      padding: 0;
    }
    .bubble--user {
      background: var(--ark-color-accent-soft);
      border-inline-end: 2px solid var(--ark-color-accent-strong);
      border-radius: 0;
      box-shadow: none;
      color: var(--ark-color-text);
    }
    .intro .avatar {
      display: none;
    }
    .salutation {
      display: block;
      font: 600 2rem/1.2 var(--ark-font-hand, cursive);
      margin-bottom: .5rem;
    }
    .suggestions {
      align-items: stretch;
      gap: 0;
      padding: 0;
    }
    .suggestion {
      align-items: center;
      background: transparent;
      border: 0;
      border-bottom: 1px solid var(--rule);
      border-radius: 0;
      color: var(--ark-color-text);
      display: flex;
      font-size: var(--ark-text-sm);
      gap: .625rem;
      letter-spacing: normal;
      line-height: 1.5;
      min-height: 3.125rem;
      padding: .625rem 0;
    }
    .suggestion svg {
      color: var(--ark-color-accent-strong);
      flex: none;
      height: 1.375rem;
      width: 1.375rem;
    }
    .suggestion:hover {
      color: var(--ark-color-accent-strong);
    }
    .composer {
      border-top: 0;
      padding: 1rem 1.25rem 1.25rem;
    }
    .field {
      background: transparent;
      border: 0;
      border-bottom: 1px solid var(--ark-color-text-subtle);
      border-radius: 0;
      padding-inline: 0;
    }
    .field:focus-within {
      border-color: var(--ark-color-focus);
      box-shadow: 0 1px var(--ark-color-focus);
    }
    textarea {
      font-size: 1rem;
    }
    .send, .send:hover:not(:disabled) {
      background: transparent;
      box-shadow: none;
      color: var(--ark-color-accent-strong);
      padding: .375rem;
    }
    @media (prefers-reduced-motion: no-preference) {
      .launcher__label::after {
        transition: transform 280ms var(--ark-ease-standard);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .intro, .row, .typing span, .bubble::after {
        animation: none;
      }
      *, *::after {
        transition: none;
      }
      .suggestion:hover {
        transform: none;
      }
    }
  }

  :host([variant="sketchbook"][docked]) {
    --chatbot-height: min(540px, calc(100dvh - var(--ark-chatbot-docked-panel-bottom, var(--ark-space-24)) - 1rem));
    @media (max-height: 540px) {
      /* The dock hides its other actions while the dialog is open. */
      --ark-chatbot-docked-panel-bottom: 1rem;
      .header, .composer {
        padding-block: .5rem;
      }
      .log {
        padding-block: .75rem;
        gap: .75rem;
      }
    }
  }
`;
