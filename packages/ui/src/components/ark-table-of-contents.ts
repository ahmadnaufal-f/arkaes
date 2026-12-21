import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import { defineElement } from "../define-element";

const HEADING_TAGS = "h2, h3, h4, h5, h6";
const HEADING_SELECTOR = `:is(${HEADING_TAGS})[id]`;
const EXCLUDED_ANCESTOR = "ark-accordion, ark-accordion-item, [hidden], [aria-hidden='true']";
const COMPACT_VIEWPORT = "(max-width: 900px)";

function containsHeading(node: Node) {
  return node instanceof Element &&
    (node.matches(HEADING_SELECTOR) || node.querySelector(HEADING_SELECTOR) !== null);
}

function affectsOutline(record: MutationRecord) {
  const { target } = record;
  if (record.type === "attributes") {
    // Removing an ID makes the heading stop matching HEADING_SELECTOR.
    if (record.attributeName === "id") return target instanceof Element && target.matches(HEADING_TAGS);
    return containsHeading(target);
  }

  // Text edits and inline markup changes can rename an existing heading.
  const element = target instanceof Element ? target : target.parentElement;
  if (element?.closest(HEADING_SELECTOR)) return true;
  return Array.from(record.addedNodes).some(containsHeading)
    || Array.from(record.removedNodes).some(containsHeading);
}

interface OutlineEntry {
  heading: HTMLElement;
  level: number;
  children: OutlineEntry[];
}

/**
 * Builds a nested outline from the headings in a document element. The active
 * link tracks the reading position and uses the same offset as heading jumps.
 *
 * @summary Scroll-aware table of contents with a mobile disclosure.
 * @attr {string} for - ID of the article body. Its headings need unique IDs.
 * @attr {number} max-depth - Deepest heading level to include, from 2 to 6. Default 4.
 * @attr {number} min-sections - Minimum number of eligible H2 headings. Default 1.
 * @attr {string} label - Navigation label. Default "On this page".
 * @cssprop [--ark-toc-max-height=none] - Maximum height of the desktop outline.
 */
export class ArkTableOfContents extends LitElement {
  static override properties = {
    contentId: { type: String, attribute: "for" },
    maxDepth: { type: Number, attribute: "max-depth" },
    minSections: { type: Number, attribute: "min-sections" },
    label: { type: String },
    hasContents: { type: Boolean, attribute: "has-contents", reflect: true },
    _compact: { state: true },
    _active: { state: true },
  };

  static override styles = css`
    :host {
      color: var(--ark-color-text);
      display: block;
      font-family: var(--ark-font-sans);
      font-size: var(--ark-text-sm);
      line-height: var(--ark-leading-normal);
      min-inline-size: 0;
    }

    :host(:not([has-contents])),
    summary {
      display: none;
    }

    details {
      max-block-size: var(--ark-toc-max-height, none);
      overflow-y: auto;
    }

    .title {
      display: block;
      font-weight: var(--ark-weight-bold);
      margin-block-end: var(--ark-space-2);
    }

    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    nav > ul {
      border-inline-start: 1px solid var(--ark-color-border);
    }

    li > ul {
      margin-inline-start: var(--ark-space-2);
    }

    a {
      border-inline-start: 2px solid transparent;
      border-start-end-radius: var(--ark-radius-xs);
      border-end-end-radius: var(--ark-radius-xs);
      color: var(--ark-color-text-muted);
      display: block;
      overflow-wrap: anywhere;
      padding: var(--ark-space-1) var(--ark-space-2);
      text-decoration: none;
    }

    nav > ul > li > a {
      font-weight: var(--ark-weight-medium);
    }

    a:hover {
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    a[aria-current="location"] {
      background: var(--ark-color-accent-soft);
      border-inline-start-color: var(--ark-color-accent-strong);
      color: var(--ark-color-accent-strong);
    }

    :is(a, summary):focus-visible {
      outline: 2px solid var(--ark-color-focus);
      outline-offset: -2px;
    }

    @media (max-width: 900px) {
      details {
        border-block: 1px solid var(--ark-color-border);
        max-block-size: none;
        overflow: visible;
      }

      summary {
        color: var(--ark-color-accent-strong);
        cursor: var(--ark-cursor-interactive, pointer);
        display: list-item;
        font-weight: var(--ark-weight-bold);
        padding-block: var(--ark-space-3);
      }

      nav {
        padding-block-end: var(--ark-space-3);
      }

      .title {
        display: none;
      }
    }

    @media (pointer: coarse) {
      a {
        align-content: center;
        box-sizing: border-box;
        min-block-size: calc(var(--ark-space-10) + var(--ark-space-1));
      }
    }
  `;

  contentId = "";
  maxDepth = 4;
  minSections = 1;
  label = "On this page";
  hasContents = false;

  private _compact = false;
  private _active: HTMLElement | null = null;
  private _content: HTMLElement | null = null;
  private _outline: OutlineEntry[] = [];
  private _headings: HTMLElement[] = [];
  private _mutations?: MutationObserver;
  private _resize?: ResizeObserver;
  private _viewport?: MediaQueryList;
  private _frame = 0;
  private _jumpTarget: HTMLElement | null = null;

  override connectedCallback() {
    super.connectedCallback();
    this._viewport = window.matchMedia(COMPACT_VIEWPORT);
    this._updateViewport();
    this._viewport.addEventListener("change", this._updateViewport);
    window.addEventListener("scroll", this._scheduleActive, { passive: true });
    window.addEventListener("resize", this._scheduleActive);
    this.ownerDocument.addEventListener("scrollend", this._finishJump);
    this.ownerDocument.addEventListener("wheel", this._cancelJump, { passive: true });
    this.ownerDocument.addEventListener("pointerdown", this._cancelJump);
    this.ownerDocument.addEventListener("keydown", this._cancelJump);
    if (this.hasUpdated) this._observeContent();
  }

  override disconnectedCallback() {
    this._viewport?.removeEventListener("change", this._updateViewport);
    this._mutations?.disconnect();
    this._resize?.disconnect();
    window.removeEventListener("scroll", this._scheduleActive);
    window.removeEventListener("resize", this._scheduleActive);
    this.ownerDocument.removeEventListener("scrollend", this._finishJump);
    this.ownerDocument.removeEventListener("wheel", this._cancelJump);
    this.ownerDocument.removeEventListener("pointerdown", this._cancelJump);
    this.ownerDocument.removeEventListener("keydown", this._cancelJump);
    this._cancelJump();
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has("contentId")) this._observeContent();
    else if (changed.has("maxDepth") || changed.has("minSections")) this._collectHeadings();
  }

  private _updateViewport = () => {
    this._compact = this._viewport?.matches ?? false;
    this._scheduleActive();
  };

  private _observeContent() {
    this._mutations?.disconnect();
    this._resize?.disconnect();
    this._content = this.ownerDocument.getElementById(this.contentId);
    if (this._content) {
      this._mutations ??= new MutationObserver((records) => {
        if (records.some(affectsOutline)) this._collectHeadings();
        // Other edits can shift headings without changing the article height.
        else this._scheduleActive();
      });
      this._mutations.observe(this._content, {
        attributeFilter: ["id", "hidden", "aria-hidden"],
        characterData: true,
        childList: true,
        subtree: true,
      });
      this._resize ??= new ResizeObserver(this._scheduleActive);
      this._resize.observe(this._content);
      if (this.ownerDocument.body !== this._content) {
        this._resize.observe(this.ownerDocument.body);
      }
    }
    this._collectHeadings();
  }

  private _collectHeadings = () => {
    const maxDepth = Number.isFinite(this.maxDepth) && this.maxDepth >= 2
      ? Math.min(6, Math.floor(this.maxDepth))
      : 4;
    const minSections = Math.max(1, Math.ceil(this.minSections) || 1);
    const seen = new Set<string>();
    const candidates = this._content?.querySelectorAll<HTMLElement>(HEADING_SELECTOR);
    const headings = Array.from(candidates ?? [])
      .filter((heading) => {
        if (!heading.id || seen.has(heading.id) || !heading.textContent?.trim()
          || heading.closest(EXCLUDED_ANCESTOR)) {
          return false;
        }
        seen.add(heading.id);
        return true;
      });

    this.hasContents = headings.filter((heading) => heading.tagName === "H2").length >= minSections;
    this._headings = this.hasContents
      ? headings.filter((heading) => Number(heading.tagName[1]) <= maxDepth)
      : [];
    this._outline = [];
    const parents: OutlineEntry[] = [];
    for (const heading of this._headings) {
      const level = Number(heading.tagName[1]);
      while ((parents.at(-1)?.level ?? 1) >= level) parents.pop();
      const entry: OutlineEntry = { heading, level, children: [] };
      const siblings = parents.at(-1)?.children ?? this._outline;
      siblings.push(entry);
      parents.push(entry);
    }

    this._updateActive();
    this.requestUpdate();
  };

  private _scheduleActive = () => {
    if (this._frame || !this._headings.length) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      this._updateActive();
    });
  };

  private _updateActive() {
    const first = this._headings[0];
    if (!first) {
      this._active = null;
      return;
    }

    const scroller = this.ownerDocument.scrollingElement ?? this.ownerDocument.documentElement;
    const atEnd = scroller.scrollTop > 0
      && scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 2;
    if (atEnd) {
      this._active = this._headings.at(-1) ?? first;
      return;
    }

    // Use the same CSS offset as the browser uses when following an anchor.
    const threshold = this._headingOffset(first) + 8;
    let active = first;
    for (const heading of this._headings) {
      if (heading.getBoundingClientRect().top > threshold) break;
      active = heading;
    }
    this._active = active;
  }

  private _headingOffset(heading: HTMLElement) {
    const scroller = this.ownerDocument.scrollingElement ?? this.ownerDocument.documentElement;
    const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
    const padding = parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;
    return margin + padding;
  }

  private _cancelJump = () => {
    this._jumpTarget = null;
  };

  private _finishJump = () => {
    const heading = this._jumpTarget;
    if (!heading) return;
    this._cancelJump();
    // A collapsing sticky header can move the target after the native fragment
    // jump is calculated. Correct that landing once the scroll has finished.
    requestAnimationFrame(() => {
      if (this.isConnected && this.ownerDocument.activeElement === heading
        && heading.getBoundingClientRect().top < this._headingOffset(heading) - 2) {
        heading.scrollIntoView({ behavior: "instant", block: "start" });
      }
    });
  };

  private _followHeading(event: MouseEvent, heading: HTMLElement) {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (!heading.hasAttribute("tabindex")) {
      heading.setAttribute("tabindex", "-1");
      heading.addEventListener("blur", () => heading.removeAttribute("tabindex"), { once: true });
    }
    this._jumpTarget = heading;
    heading.focus({ preventScroll: true });
    if (this._compact) {
      const disclosure = this.renderRoot.querySelector("details");
      if (disclosure) disclosure.open = false;
    }
  }

  private _renderEntries(entries: readonly OutlineEntry[]): TemplateResult {
    return html`
      <ul role="list">
        ${entries.map(({ heading, children }) => html`
          <li>
            <a
              href=${`#${encodeURIComponent(heading.id)}`}
              aria-current=${heading === this._active ? "location" : nothing}
              @click=${(event: MouseEvent) => this._followHeading(event, heading)}
            >${heading.textContent?.trim()}</a>
            ${children.length ? this._renderEntries(children) : nothing}
          </li>
        `)}
      </ul>
    `;
  }

  override render() {
    if (!this.hasContents) return nothing;
    return html`
      <details ?open=${!this._compact}>
        <summary>${this.label}</summary>
        <nav aria-label=${this.label}>
          <span class="title" aria-hidden="true">${this.label}</span>
          ${this._renderEntries(this._outline)}
        </nav>
      </details>
    `;
  }
}

export const defineArkTableOfContents = () => {
  defineElement("ark-table-of-contents", ArkTableOfContents);
};

declare global {
  interface HTMLElementTagNameMap {
    "ark-table-of-contents": ArkTableOfContents;
  }
}
