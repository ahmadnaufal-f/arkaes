import { css, html, LitElement, svg, type PropertyValues } from "lit";
import { defineElement } from "../define-element";

/**
 * ArkAccordionItem — a single expandable section.
 *
 * Attributes:
 *   heading (string)  — plain-text trigger label; override with slot="trigger" for rich content.
 *   open    (boolean) — reflects open state; toggled on trigger click.
 *   expand-cursor-label / collapse-cursor-label (string) — wording for the
 *     ark-cursor label chip while the trigger is hovered (defaults "Expand" /
 *     "Collapse", picked by open state); inert when no cursor is mounted.
 *   auto-scroll-when-expanded (boolean) — when the item opens, scroll the page
 *     so the trigger sits at the top of the viewport. Set --accordion-scroll-margin
 *     to clear a sticky header. Never fires for an item rendered open on load.
 *
 * Slots:
 *   trigger  — optional rich-text heading; falls back to the `heading` attribute.
 *   (default) — the expandable body content.
 *
 * Events:
 *   ark-accordion:toggle — bubbles, composed. detail: { open: boolean }
 *
 * CSS custom properties:
 *   --accordion-trigger-padding (default: 28px 0)
 *   --accordion-heading-size    (default: clamp(1.25rem, 2vw, 1.75rem))
 *   --accordion-duration        (default: 360ms)
 *   --accordion-body-padding    (default: 40px)
 *   --accordion-scroll-margin   (default: 0px)
 *
 * @summary A single expandable accordion section.
 * @slot summary - Optional always-visible text beneath a sketchbook trigger.
 * @slot trigger - Optional rich-text heading; falls back to the `heading` attribute.
 * @slot - The expandable body content.
 * @fires ark-accordion:toggle - Bubbles, composed. detail: `{ open: boolean }`.
 * @cssprop [--accordion-trigger-padding=28px 0] - Padding around the trigger row.
 * @cssprop --accordion-sketch-trigger-width - Width of the sketchbook trigger.
 * @cssprop --accordion-sketch-icon-order - Flex order of the sketchbook plus/minus.
 * @cssprop --accordion-sketch-heading-font - Trigger type in the sketchbook variant.
 * @cssprop [--accordion-heading-size=clamp(1.25rem, 2vw, 1.75rem)] - Heading font size.
 * @cssprop [--accordion-duration=360ms] - Expand/collapse animation duration.
 * @cssprop [--accordion-body-padding=40px] - Padding around the body content.
 * @cssprop [--accordion-scroll-margin=0px] - Gap left above the trigger when
 *   `auto-scroll-when-expanded` scrolls it to the top — size it to a sticky header.
 */
export class ArkAccordionItem extends LitElement {
  static override properties = {
    variant: { type: String, reflect: true },
    headingLevel: { type: Number, attribute: "heading-level" },
    heading: { type: String },
    open: { type: Boolean, reflect: true },
    expandCursorLabel: { type: String, attribute: "expand-cursor-label" },
    collapseCursorLabel: { type: String, attribute: "collapse-cursor-label" },
    autoScrollWhenExpanded: {
      type: Boolean,
      reflect: true,
      attribute: "auto-scroll-when-expanded",
    },
  };

  /**
   * How far (px) the trigger may already sit from its scroll target before an
   * auto-scroll is worth doing — keeps a sub-pixel offset from nudging the page.
   */
  private static readonly SCROLL_TOLERANCE_PX = 2;

  private _uid = `ark-acc-${Math.random().toString(36).slice(2, 9)}`;
  private _hasCompletedFirstUpdate = false;
  private _realignScrollTimer = 0;

  /** Use the simple plus/minus sketchbook disclosure. */
  variant: "" | "sketchbook" = "";
  /** Give the sketchbook trigger a heading level when the disclosure titles an article. */
  headingLevel?: number;
  heading = "";
  open = false;
  expandCursorLabel = "Expand";
  collapseCursorLabel = "Collapse";
  autoScrollWhenExpanded = false;

  static override styles = css`
    :host {
      border-bottom: 1px solid var(--ark-color-border);
      display: block;
      /* Honoured by scrollIntoView() when auto-scroll-when-expanded is on. */
      scroll-margin-top: var(--accordion-scroll-margin, 0px);
    }

    .trigger {
      align-items: center;
      background: transparent;
      border: none;
      color: inherit;
      cursor: var(--ark-cursor-interactive, pointer);
      display: flex;
      font: inherit;
      justify-content: space-between;
      padding: var(--accordion-trigger-padding, 28px 0);
      text-align: left;
      width: 100%;
    }

    .trigger:focus-visible {
      border-radius: var(--ark-radius-xs);
      outline: 2px solid var(--ark-color-focus);
      outline-offset: 4px;
    }

    .heading-slot {
      color: var(--ark-color-text);
      font-family: var(--ark-font-display);
      font-size: var(--accordion-heading-size, clamp(1.25rem, 2vw, 1.75rem));
      font-weight: var(--ark-weight-thin);
      line-height: 1.1;
      transition: color var(--ark-duration-fast);
    }

    :host(:hover) .heading-slot,
    :host([open]) .heading-slot {
      color: var(--ark-color-accent-strong);
    }

    .icon {
      color: var(--ark-color-text-subtle);
      flex-shrink: 0;
      margin-left: var(--ark-space-6);
      transition: transform var(--ark-duration-normal) var(--ark-ease-standard);
    }

    :host([open]) .icon {
      transform: rotate(180deg);
    }

    /*
     * Grid-row animation: 0fr → 1fr smoothly reveals height without
     * needing a known pixel value. The inner .body-min wrapper keeps
     * min-height: 0 so it can collapse to nothing.
     */
    :host([variant="sketchbook"]) { border-bottom: 0; }

    :host([variant="sketchbook"]) .trigger {
      gap: var(--ark-space-3);
      min-height: 44px;
      padding: var(--accordion-trigger-padding, 0);
      width: var(--accordion-sketch-trigger-width, 100%);
    }

    :host([variant="sketchbook"]) .heading-slot {
      font: var(--accordion-sketch-heading-font, inherit);
      overflow-wrap: anywhere;
    }

    :host([variant="sketchbook"]) .icon {
      color: var(--ark-color-accent);
      display: inline-flex;
      margin-left: 0;
      order: var(--accordion-sketch-icon-order, 0);
      transform: none;
    }

    :host([variant="sketchbook"][open]) .plus-vertical { display: none; }

    .body-clip {
      display: grid;
      grid-template-rows: 0fr;
      overflow: hidden;
      transition: grid-template-rows var(--accordion-duration, 360ms)
        var(--ark-ease-standard, cubic-bezier(0.4, 0, 0.2, 1));
    }

    :host([open]) .body-clip {
      grid-template-rows: 1fr;
    }

    .body-min {
      min-height: 0;
      overflow: hidden;
    }

    .body-content {
      padding-bottom: var(--accordion-body-padding, 40px);
    }

    :host([variant="sketchbook"]) .body-content {
      padding-bottom: var(--accordion-body-padding, 0);
    }

    @media (prefers-reduced-motion: reduce) {
      .body-clip,
      .icon,
      .heading-slot {
        transition: none;
      }
    }
  `;

  override updated(changed: PropertyValues) {
    const isFirstUpdate = !this._hasCompletedFirstUpdate;
    this._hasCompletedFirstUpdate = true;

    // An item rendered `open` on load reaches this in its first update; scrolling
    // then would yank the viewport away from the top of the page on arrival.
    if (isFirstUpdate || !changed.has("open")) return;
    window.clearTimeout(this._realignScrollTimer);
    if (!this.open || !this.autoScrollWhenExpanded) return;

    this._scrollTriggerToTop();
    // The body reveal animates over --accordion-duration, and in type="single" a
    // sibling above may be collapsing across the same window — either shifts this
    // trigger while the scroll above is in flight, so re-align once it settles.
    this._realignScrollTimer = window.setTimeout(() => {
      if (this.open) this._scrollTriggerToTop();
    }, this._getAnimationDuration() + 50);
  }

  override disconnectedCallback() {
    window.clearTimeout(this._realignScrollTimer);
    super.disconnectedCallback();
  }

  override willUpdate(changed: PropertyValues) {
    // Move focus while the panel is still focusable, before inert is applied.
    if (changed.has("open") && !this.open) {
      const active = this.ownerDocument.activeElement;
      const panel = this.renderRoot.querySelector<HTMLElement>(".body-clip");
      const slotted = panel?.querySelector("slot")?.assignedElements({ flatten: true }) ?? [];
      const panelContainsFocus = panel?.contains(active) ||
        slotted.some((node) => node.contains(active));
      if (panelContainsFocus) {
        this.renderRoot.querySelector<HTMLButtonElement>(".trigger")?.focus();
      }
    }
  }

  private _getAnimationDuration() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
    const panel = this.renderRoot.querySelector<HTMLElement>(".body-clip");
    if (!panel) return 0;
    return Math.max(0, ...getComputedStyle(panel).transitionDuration.split(",").map((part) => {
      const duration = Number.parseFloat(part) || 0;
      return part.trim().endsWith("ms") ? duration : duration * 1000;
    }));
  }

  /**
   * Bring the trigger to the top of its scrollport, unless it is already there.
   * `scroll-margin-top` (via --accordion-scroll-margin) offsets the landing spot,
   * and is measured here so the "already there" test agrees with the browser.
   */
  private _scrollTriggerToTop() {
    const distanceFromTarget =
      this.getBoundingClientRect().top -
      (parseFloat(getComputedStyle(this).scrollMarginTop) || 0);
    const tolerance = ArkAccordionItem.SCROLL_TOLERANCE_PX;
    if (Math.abs(distanceFromTarget) <= tolerance) return;

    this.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  private _toggle() {
    this.open = !this.open;
    this.dispatchEvent(
      new CustomEvent("ark-accordion:toggle", {
        bubbles: true,
        composed: true,
        detail: { open: this.open },
      }),
    );
  }

  override render() {
    const triggerId = `${this._uid}-trigger`;
    const contentId = `${this._uid}-content`;

    const trigger = html`
      <button
        id=${triggerId}
        class="trigger"
        type="button"
        aria-expanded=${this.open ? "true" : "false"}
        aria-controls=${contentId}
        data-cursor-label=${this.open
          ? this.collapseCursorLabel
          : this.expandCursorLabel}
        @click=${this._toggle}
      >
        <span class="heading-slot">
          <slot name="trigger">${this.heading}</slot>
        </span>
        <span class="icon" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            ${this.variant === "sketchbook"
              ? svg`
                <path d="M3 8h10" stroke-linecap="round" />
                <path class="plus-vertical" d="M8 3v10" stroke-linecap="round" />
              `
              : svg`<path d="M3 6l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />`}
          </svg>
        </span>
      </button>
    `;
    const sketchbook = this.variant === "sketchbook";
    const headingLevel = this.headingLevel;
    const hasHeading =
      sketchbook &&
      headingLevel &&
      Number.isInteger(headingLevel) &&
      headingLevel >= 1 &&
      headingLevel <= 6;

    return html`
      ${hasHeading ? html`<div role="heading" aria-level=${headingLevel}>${trigger}</div>` : trigger}
      ${sketchbook ? html`<slot name="summary"></slot>` : null}

      <div
        id=${contentId}
        class="body-clip"
        role="region"
        aria-labelledby=${triggerId}
        ?inert=${!this.open}
      >
        <div class="body-min">
          <div class="body-content">
            <slot></slot>
          </div>
        </div>
      </div>
    `;
  }
}

/**
 * ArkAccordion — optional root that coordinates items.
 *
 * Attributes:
 *   type ("multiple" | "single") — "single" closes other items when one opens.
 *   auto-scroll-when-expanded (boolean) — opt every item in to scrolling its
 *     trigger to the top of the viewport when it opens. Purely additive: an item
 *     can set the attribute on itself, and this never switches one back off.
 *
 * @summary Optional accordion root that coordinates its items.
 * @slot - The `ark-accordion-item` children.
 */
export class ArkAccordion extends LitElement {
  static override properties = {
    type: { type: String, reflect: true },
    autoScrollWhenExpanded: {
      type: Boolean,
      reflect: true,
      attribute: "auto-scroll-when-expanded",
    },
  };

  type: "multiple" | "single" = "multiple";
  autoScrollWhenExpanded = false;

  static override styles = css`
    :host {
      border-top: 1px solid var(--ark-color-border);
      display: block;
    }
  `;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener("ark-accordion:toggle", this._handleToggle);
  }

  override disconnectedCallback() {
    this.removeEventListener("ark-accordion:toggle", this._handleToggle);
    super.disconnectedCallback();
  }

  override updated(changed: PropertyValues) {
    if (changed.has("autoScrollWhenExpanded")) this._syncAutoScroll();
  }

  // Also runs on slotchange, so items added later inherit the root's setting.
  private _syncAutoScroll = () => {
    if (!this.autoScrollWhenExpanded) return;
    this.querySelectorAll<ArkAccordionItem>("ark-accordion-item").forEach(
      (item) => {
        item.autoScrollWhenExpanded = true;
      },
    );
  };

  private _handleToggle = (e: Event) => {
    if (this.type !== "single") return;
    const opened = e.target as ArkAccordionItem;
    if (!opened.open) return;
    this.querySelectorAll<ArkAccordionItem>("ark-accordion-item").forEach(
      (item) => {
        if (item !== opened) item.open = false;
      },
    );
  };

  override render() {
    return html`<slot @slotchange=${this._syncAutoScroll}></slot>`;
  }
}

export const defineArkAccordion = () => {
  defineElement("ark-accordion", ArkAccordion);
  defineElement("ark-accordion-item", ArkAccordionItem);
};

declare global {
  interface HTMLElementTagNameMap {
    "ark-accordion": ArkAccordion;
    "ark-accordion-item": ArkAccordionItem;
  }
}
