import { css, html, LitElement, type PropertyValues } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { when } from "lit/directives/when.js";
import { defineElement } from "../define-element";
import { pencilOutline, pencilOutlineStyles } from "../styles/pencil-outline";
import { defineArkSpinner } from "./ark-spinner";

export enum ButtonVariant {
  Primary = "primary",
  Secondary = "secondary",
  Outline = "outline",
  Ghost = "ghost",
  Link = "link",
  Command = "command",
  Pencil = "pencil",
}

export enum ButtonTone {
  Neutral = "neutral",
  Danger = "danger",
}

export type ButtonSize = "sm" | "md" | "lg";
export type ButtonVariantValue = `${ButtonVariant}`;
export type ButtonToneValue = `${ButtonTone}`;

const buttonSizes = new Set<string>(["sm", "md", "lg"]);
const buttonVariants = new Set<string>(Object.values(ButtonVariant));
const buttonTones = new Set<string>(Object.values(ButtonTone));

const normalizeButtonSize = (size: string): ButtonSize =>
  (buttonSizes.has(size) ? size : "md") as ButtonSize;

const normalizeButtonVariant = (variant: string): ButtonVariantValue =>
  (buttonVariants.has(variant) ? variant : ButtonVariant.Primary) as ButtonVariantValue;

const normalizeButtonTone = (tone: string): ButtonToneValue =>
  (buttonTones.has(tone) ? tone : ButtonTone.Neutral) as ButtonToneValue;

/**
 * Renders a native `<button>` or an `<a>` when `href` is set. Choose a
 * filled, outlined, ghost, text link, monospace command, or pencil oval
 * treatment. Loading and destructive states are available for every variant.
 *
 * @summary Button / link action.
 * @slot - The button label.
 * @slot prefix - Leading glyph (e.g. a back arrow).
 * @slot suffix - Trailing glyph (e.g. a forward arrow).
 * @csspart button - The rendered button or anchor.
 * @cssprop --ark-button-font-size - Override the variant and size's font size.
 * @cssprop --ark-button-link-min-height - Optional minimum target height for link actions.
 * @cssprop --ark-button-link-weight - Font weight for link actions.
 * @cssprop [--ark-button-primary-bg=var(--ark-color-text)] - Primary variant background.
 * @cssprop [--ark-button-primary-bg-hover=var(--ark-color-text-soft)] - Primary hover background.
 * @cssprop [--ark-button-primary-fg=var(--ark-color-bg)] - Primary variant text color.
 */
export class ArkButton extends LitElement {
  static override properties = {
    controls: { attribute: "aria-controls", type: String },
    disabled: { reflect: true, type: Boolean },
    expanded: { attribute: "aria-expanded", type: String },
    fullWidth: { attribute: "full-width", reflect: true, type: Boolean },
    href: { type: String },
    loading: { reflect: true, type: Boolean },
    loadingPromise: { attribute: false },
    rel: { type: String },
    size: { reflect: true, type: String },
    target: { type: String },
    tone: { reflect: true, type: String },
    type: { type: String },
    variant: { reflect: true, type: String },
  };

  static override styles = [pencilOutlineStyles, css`
    :host {
      --button-font-size: var(--ark-font-size-sm);
      --button-link-font-size: var(--ark-font-size-md);
      --button-min-height: 3rem;
      --button-padding: var(--ark-space-4) var(--ark-space-8);

      display: inline-flex;
    }

    :host([size="sm"]) {
      --button-font-size: var(--ark-font-size-xs);
      --button-link-font-size: var(--ark-font-size-sm);
      --button-min-height: 2.25rem;
      --button-padding: var(--ark-space-2) var(--ark-space-4);
    }

    :host([size="lg"]) {
      --button-link-font-size: var(--ark-font-size-lg);
      --button-min-height: 3.25rem;
      --button-padding: var(--ark-space-4) var(--ark-space-10);
    }

    :host([full-width]) {
      width: 100%;
    }

    ark-spinner {
      --spinner-color: currentColor;
    }

    .button {
      align-items: center;
      background: var(--button-bg, transparent);
      border: 1px solid var(--button-border-color, transparent);
      border-radius: var(--ark-radius-xs);
      color: var(--button-fg, var(--ark-color-text));
      cursor: var(--ark-cursor-interactive, pointer);
      display: inline-flex;
      font-family: var(--ark-font-sans);
      font-size: var(--ark-button-font-size, var(--button-font-size));
      font-weight: var(--ark-weight-medium);
      gap: var(--button-gap, var(--ark-space-2));
      justify-content: center;
      line-height: 1.5;
      min-height: var(--button-min-height);
      overflow: hidden;
      padding: var(--button-padding);
      position: relative;
      text-decoration: none;
      transition:
        background var(--ark-duration-normal) var(--ark-ease-out),
        border-color var(--ark-duration-normal) var(--ark-ease-out),
        color var(--ark-duration-normal) var(--ark-ease-out);
      width: 100%;

      &:not(:disabled):not([aria-disabled="true"]) {
        &:hover {
          background: var(--button-bg-hover, var(--button-bg, transparent));
          border-color: var(--button-border-color-hover, var(--button-border-color, transparent));
          color: var(--button-fg-hover, var(--button-fg));
        }

        &:active {
          background: var(--button-bg-active, var(--button-bg-hover, var(--button-bg, transparent)));
        }
      }

      &:focus-visible {
        outline: 2px solid var(--ark-color-focus);
        outline-offset: 4px;
      }
    }

    .label {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host(:not([variant])),
    :host([variant="primary"]) {
      --button-bg: var(--ark-button-primary-bg, var(--ark-color-text));
      --button-bg-hover: var(--ark-button-primary-bg-hover, var(--ark-color-text-soft));
      --button-fg: var(--ark-button-primary-fg, var(--ark-color-bg));
    }

    :host([variant="secondary"]) {
      --button-bg: var(--ark-color-accent-soft);
      --button-bg-hover: color-mix(in srgb, var(--ark-color-accent) 14%, var(--ark-color-accent-soft));
      --button-border-color: var(--ark-color-border);
      --button-border-color-hover: var(--ark-color-accent);
      --button-fg: var(--ark-color-accent-strong);
    }

    :host([variant="outline"]) {
      --button-bg-hover: var(--ark-color-surface-soft);
      --button-border-color: var(--ark-color-neutral-500);
      --button-border-color-hover: var(--ark-color-accent);
      --button-fg: var(--ark-color-text);
      --button-fg-hover: var(--ark-color-accent-strong);
    }

    :host([variant="ghost"]) {
      --button-bg-active: var(--ark-color-accent-soft);
      --button-bg-hover: var(--ark-color-surface-soft);
      --button-fg: var(--ark-color-text-muted);
      --button-fg-hover: var(--ark-color-text);
    }

    :host([variant="link"]) {
      --button-fg: var(--ark-color-text);
      --button-fg-hover: var(--ark-color-accent-strong);
      --button-gap: var(--ark-space-1);
      --button-underline-color: var(--ark-color-blush-400);
    }

    :host([variant="link"]) .button {
      border: 0;
      font-size: var(--ark-button-font-size, var(--button-link-font-size));
      font-weight: var(--ark-button-link-weight, var(--ark-weight-regular));
      justify-content: flex-start;
      min-height: var(--ark-button-link-min-height, 0);
      overflow: visible;
      padding: 0;
    }

    :host([variant="link"]) .label {
      text-decoration: underline var(--button-underline-color);
      text-underline-offset: .4em;
    }

    :host([variant="link"]) .button:not(:disabled, [aria-disabled="true"]):hover .label {
      text-decoration-color: currentColor;
    }

    :host([variant="command"]) {
      --button-font-size: var(--ark-font-size-xs);
      --button-gap: var(--ark-space-2);
      --button-fg: var(--ark-color-text-muted);
      --button-fg-hover: var(--ark-color-accent);
    }

    :host([variant="command"]) .button {
      border: 0;
      font-family: var(--ark-font-mono);
      font-weight: var(--ark-weight-regular);
      min-height: calc(var(--ark-space-10) + var(--ark-space-1));
      overflow: visible;
      padding: 0;
    }

    :host([variant="command"]) ::slotted([slot="prefix"]),
    :host([variant="command"]) ::slotted([slot="suffix"]) {
      color: var(--button-fg-hover);
    }

    :host([variant="pencil"]) {
      --button-fg: var(--ark-color-text);
      --button-fg-hover: var(--ark-color-accent-strong);
    }

    :host([variant="pencil"]) .button {
      border-radius: var(--ark-radius-full);
      overflow: visible;
    }

    :host(:not([variant])[tone="danger"]),
    :host([variant="primary"][tone="danger"]) {
      --button-bg: var(--ark-color-danger);
      --button-bg-hover: color-mix(in srgb, var(--ark-color-danger), var(--ark-color-text) 20%);
      --button-fg: var(--ark-color-bg);
    }

    :host([variant="secondary"][tone="danger"]) {
      --button-bg: color-mix(in srgb, var(--ark-color-danger) 12%, var(--ark-color-bg));
      --button-bg-hover: color-mix(in srgb, var(--ark-color-danger) 20%, var(--ark-color-bg));
      --button-border-color-hover: var(--ark-color-danger);
      --button-fg: color-mix(in srgb, var(--ark-color-danger), var(--ark-color-text) 25%);
    }

    :host([variant="outline"][tone="danger"]) {
      --button-bg-hover: color-mix(in srgb, var(--ark-color-danger) 8%, var(--ark-color-bg));
      --button-border-color-hover: var(--ark-color-danger);
      --button-fg: var(--ark-color-danger);
      --button-fg-hover: var(--ark-color-danger);
    }

    :host([variant="ghost"][tone="danger"]) {
      --button-bg-active: color-mix(in srgb, var(--ark-color-danger) 14%, var(--ark-color-bg));
      --button-bg-hover: color-mix(in srgb, var(--ark-color-danger) 8%, var(--ark-color-bg));
      --button-fg: var(--ark-color-danger);
      --button-fg-hover: var(--ark-color-danger);
    }

    :host([variant="link"][tone="danger"]) {
      --button-fg: var(--ark-color-danger);
      --button-fg-hover: var(--ark-color-danger);
      --button-underline-color: var(--ark-color-danger);
    }

    :host([variant="command"][tone="danger"]),
    :host([variant="pencil"][tone="danger"]) {
      --button-fg: var(--ark-color-danger);
      --button-fg-hover: color-mix(in srgb, var(--ark-color-danger), var(--ark-color-text) 25%);
      --pencil-outline-color: var(--ark-color-danger);
    }

    :host([full-width]) .button {
      width: 100%;
    }

    .button:disabled,
    .button[aria-disabled="true"] {
      cursor: not-allowed;
      opacity: 0.55;
    }

    /* Loading state: keep full opacity and swap cursor; works for both loading and loadingPromise */
    .button:disabled[aria-busy="true"] {
      cursor: progress;
      opacity: 1;
    }

    .button[aria-disabled="true"][aria-busy="true"] {
      cursor: progress;
    }
  `];

  controls = "";
  href = "";
  disabled = false;
  expanded?: string;
  fullWidth = false;
  loading = false;
  rel = "";
  target = "";
  type: "button" | "submit" | "reset" = "button";

  private _size?: ButtonSize;
  private _tone?: ButtonToneValue;
  private _variant?: ButtonVariantValue;

  private _loadingPromiseValue: Promise<unknown> | undefined;
  private _promisePending = false;

  constructor() {
    super();

    this.size = "md";
    this.tone = ButtonTone.Neutral;
    this.variant = ButtonVariant.Primary;
  }

  get size() {
    return this._size ?? "md";
  }

  set size(value: ButtonSize | string) {
    const oldSize = this._size;
    this._size = normalizeButtonSize(value);
    this.requestUpdate("size", oldSize);
  }

  get tone() {
    return this._tone ?? ButtonTone.Neutral;
  }

  set tone(value: ButtonToneValue | string) {
    const oldTone = this._tone;
    this._tone = normalizeButtonTone(value);
    this.requestUpdate("tone", oldTone);
  }

  get variant() {
    return this._variant ?? ButtonVariant.Primary;
  }

  set variant(value: ButtonVariantValue | string) {
    const oldVariant = this._variant;
    this._variant = normalizeButtonVariant(value);
    this.requestUpdate("variant", oldVariant);
  }

  get loadingPromise(): Promise<unknown> | undefined {
    return this._loadingPromiseValue;
  }

  set loadingPromise(p: Promise<unknown> | undefined) {
    const old = this._loadingPromiseValue;
    this._loadingPromiseValue = p;

    if (p) {
      this._promisePending = true;
      const clearPending = () => {
        if (this._loadingPromiseValue === p) {
          this._promisePending = false;
          this.requestUpdate();
        }
      };
      // Handle both outcomes on the derived promise too. `finally()` creates
      // a rejected promise when `p` rejects, which would be unhandled here.
      p.then(clearPending, clearPending);
    } else {
      this._promisePending = false;
    }

    this.requestUpdate("loadingPromise", old);
  }

  private get _isEffectivelyLoading() {
    return this.loading || this._promisePending;
  }

  private get _buttonType() {
    return this.type === "submit" || this.type === "reset" ? this.type : "button";
  }

  private get _linkRel() {
    if (this.rel) return this.rel;
    return this.target === "_blank" ? "noopener noreferrer" : undefined;
  }

  private _handleDisabledClick(event: Event) {
    if (!this.disabled && !this._isEffectivelyLoading) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>(".button")?.focus(options);
  }

  protected override updated(changed: PropertyValues<this>) {
    if (!this.controls || (!changed.has("controls") && !changed.has("href"))) return;
    const button = this.renderRoot.querySelector<HTMLElement>(".button");
    const scope = this.getRootNode();
    if (!button || !("ariaControlsElements" in button)) return;
    if (!(scope instanceof Document || scope instanceof ShadowRoot)) return;

    // An ID on the shadow button cannot resolve a panel in the caller's tree.
    const panels = this.controls.trim().split(/\s+/)
      .map((id) => scope.getElementById(id))
      .filter((panel): panel is HTMLElement => panel instanceof HTMLElement);
    if (panels.length) button.ariaControlsElements = panels;
  }

  private _renderContent(isLoading: boolean) {
    const spinner = when(isLoading, () => html`<ark-spinner size="sm" decorative></ark-spinner>`);
    return html`
      ${spinner}<slot name="prefix"></slot><span class="label"><slot></slot></span>
      <slot name="suffix"></slot>${when(this.variant === ButtonVariant.Pencil, () => pencilOutline)}
    `;
  }

  override render(): unknown {
    const isLoading = this._isEffectivelyLoading;
    const className = this.variant === ButtonVariant.Pencil ? "button pencil-control" : "button";

    if (this.href) {
      const inactive = this.disabled || isLoading;
      return html`
        <a
          class=${className}
          part="button"
          href=${ifDefined(inactive ? undefined : this.href)}
          target=${ifDefined(this.target || undefined)}
          rel=${ifDefined(this._linkRel)}
          aria-disabled=${ifDefined(inactive ? "true" : undefined)}
          aria-busy=${ifDefined(isLoading ? "true" : undefined)}
          aria-controls=${ifDefined(this.controls || undefined)}
          aria-expanded=${ifDefined(this.expanded)}
          tabindex=${ifDefined(inactive ? "-1" : undefined)}
          @click=${this._handleDisabledClick}
        >
          ${this._renderContent(isLoading)}
        </a>
      `;
    }

    return html`
      <button
        class=${className}
        part="button"
        type=${this._buttonType}
        ?disabled=${this.disabled || isLoading}
        aria-busy=${ifDefined(isLoading ? "true" : undefined)}
        aria-controls=${ifDefined(this.controls || undefined)}
        aria-expanded=${ifDefined(this.expanded)}
      >
        ${this._renderContent(isLoading)}
      </button>
    `;
  }
}

export const defineArkButton = () => {
  defineArkSpinner();
  defineElement("ark-button", ArkButton);
};

declare global {
  interface HTMLElementTagNameMap {
    "ark-button": ArkButton;
  }
}
