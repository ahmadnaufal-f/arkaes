import { css, html, LitElement } from "lit";
import { when } from "lit/directives/when.js";
import { defineElement } from "../define-element";

/**
 * Custom property published on `:root` carrying the viewport-relative bottom
 * edge of the pinned hero (`0px` while it is not pinned). Page CSS offsets
 * in-page scrolling against it — see `_publishPinnedBottom`.
 */
const PINNED_BOTTOM_PROP = "--ark-project-header-pinned-bottom";

/**
 * Identity of the header that last wrote {@link PINNED_BOTTOM_PROP}. A page has
 * one header, but ClientRouter navigations overlap two — the incoming one
 * publishes while the outgoing one is still mounted, and without this the
 * outgoing teardown would clear the value its replacement had just written.
 *
 * Each instance's own token stands in for the instance: only identity is ever
 * compared, and holding an element reference here would keep a disconnected
 * header alive for as long as the module is loaded.
 */
let pinnedBottomOwner: symbol | null = null;

/** Shared inline-style snapshot while one or more headers own scroll anchoring. */
let scrollAnchoringOwner: symbol | null = null;
let scrollAnchoringRoot: HTMLElement | null = null;
let previousOverflowAnchor = "";
let previousOverflowAnchorPriority = "";

/**
 * ArkProjectHeader is the hero header shown at the top of a case study or
 * project detail page. A meta column (eyebrow, tags, title) sits beside a large
 * faded visual watermark.
 *
 * The `visual` slot takes the page thumbnail and the `tag` slot takes the
 * tag/stack chips. `eyebrow` and `heading` are plain-text attributes; a `title`
 * slot can override the heading with custom markup.
 *
 * The hero pins flush with the top of the viewport and collapses its padding
 * once scrolled past. `:host` is `display: contents` so the sticky header's
 * containing block is the page ancestor (e.g. `.cs-page`) rather than the host
 * box, letting it stay pinned across the whole article.
 *
 * The fixed site nav floats over the pinned hero rather than pushing it down —
 * that is what keeps article text from scrolling through the gap between the
 * two while ark-navigation is in its see-through immersive state — so the hero
 * reserves room for the chrome as start padding instead of as a stick offset.
 * Both are configurable: `--ark-project-header-chrome-clearance` and
 * `--ark-project-header-stick-top`.
 *
 * While pinned it publishes its bottom edge on `:root` as
 * `--ark-project-header-pinned-bottom` (`0px` when not pinned) so page CSS can
 * keep in-page scrolling clear of it even when scrolling up reveals it.
 *
 * The pinned hero slides offscreen on downward scroll and returns on upward
 * scroll. The host exposes data-offscreen once the hero leaves the viewport.
 *
 * @summary Sticky project / case-study header.
 * @slot breadcrumbs - Optional breadcrumb navigation above the eyebrow.
 * @slot visual - The page thumbnail / watermark visual.
 * @slot title - Overrides the `heading` attribute with custom markup.
 * @slot tag - The tag / stack chips.
 * @cssprop [--ark-project-header-stick-top=0px] - Offset from the top when pinned.
 * @cssprop [--ark-project-header-chrome-clearance=86px] - Room held at the top
 *   of the hero for the fixed nav that floats over it.
 * @cssprop [--ark-project-header-title-lines=2] - Lines the title may run to
 *   while pinned before it is ellipsised. Unpinned it is never clamped.
 */
export class ArkProjectHeader extends LitElement {
  static override properties = {
    eyebrow: { type: String },
    heading: { type: String, attribute: "heading" },
  };

  eyebrow = "";
  heading = "";

  /** This instance's stand-in for `this` in {@link pinnedBottomOwner}. */
  private readonly _ownerToken = Symbol("ark-project-header");

  private _sentinel: HTMLElement | null = null;
  private _hero: HTMLElement | null = null;
  private _visualEl: HTMLElement | null = null;
  private _stuck = false;
  private _lastScrollY = 0;
  private _wheelTimer?: number;
  private _lastWheel = -Infinity;
  private _wheelPull: number | null = null;
  private _touch: Touch | null = null;
  private _visibilityObserver: IntersectionObserver | null = null;
  private _ticking = false;
  private _heroResize: ResizeObserver | null = null;
  private _heroHeight = 0;
  private _stickTop = 0;
  private _publishedPinnedBottom = -1;

  static override styles = css`
    :host {
      display: contents;
      /* Pinned flush with the top of the page rather than under the nav: the
         nav is see-through in its immersive small-screen state, and parking the
         hero below it left a band of article text scrolling between the two.
         The clearance below is what keeps the title out from under the chrome. */
      --_stick-top: var(--ark-project-header-stick-top, 0px);
      /* Room reserved at the top of the hero for the fixed site chrome that
         floats over it — the condensed nav bar (60px) and, on small screens,
         ark-navigation's immersive floating row (68px) — plus breathing room.
         The scrim under that row fades out at its own bottom edge, so the title
         only has to clear the row itself, not the gradient. */
      --_chrome-clearance: var(--ark-project-header-chrome-clearance, 86px);
      /* Applied only while pinned: past this many lines the header eats the
         reading area it is supposed to be labelling. */
      --_title-lines: var(--ark-project-header-title-lines, 2);
      /* Floor for the unstuck hero. It exists to give the slotted visual room;
         a consumer that slots no visual (the blog does not) is left with that
         much empty space under the title, so it is tunable. */
      --_min-height: var(--ark-project-header-min-height, 240px);
    }

    /* Zero-height marker in normal flow, sitting exactly on the hero's top
       edge: once its bottom passes the top of the viewport the hero has reached
       its stick offset, which is the moment to mark it "stuck". */
    .sentinel {
      display: block;
      height: var(--_stick-top);
    }

    .hero {
      align-items: center;
      background: var(--ark-color-background);
      display: flex;
      flex-direction: row-reverse;
      gap: 80px;
      min-height: var(--_min-height);
      overflow: hidden;
      /* The start padding carries the chrome clearance in both states — pinned
         at the top of the viewport, the hero slides under the nav, so the gap
         has to come from inside the hero rather than from a sticky offset. */
      padding-block: calc(var(--_chrome-clearance) + var(--ark-space-8)) 36px;
      padding-inline: var(--site-content-padding);
      position: sticky;
      top: var(--_stick-top);
      z-index: 10;
      transition:
        padding var(--ark-duration-normal) var(--ark-ease-standard),
        min-height var(--ark-duration-normal) var(--ark-ease-standard),
        /* On a jump to the top, bring the hero back before it finishes expanding. */
        transform var(--ark-duration-fast) var(--ark-ease-standard);
    }

    .hero.is-stuck {
      min-height: 0;
      padding-block: var(--_chrome-clearance) var(--ark-space-5);
      box-shadow: var(--ark-shadow-md);
      transition-duration: var(--ark-duration-normal);
    }

    .hero.is-stuck.is-hidden {
      transform: translateY(calc(-100% - var(--_stick-top)));
      box-shadow: none;
    }

    /* Visual illustration: a faint, background-less watermark beside the meta. */
    .visual {
      --thumbnail-background: none;
      --thumbnail-height: 100%;
      flex: 1;
      pointer-events: none;
      height: var(--_visual-collapsed-h, auto);
      transition:
        height var(--ark-duration-normal) var(--ark-ease-standard),
        margin-block-end var(--ark-duration-normal) var(--ark-ease-standard);
    }

    /* The faded opacity must live on the thumbnail itself — the element that
       carries the view-transition-name — not on this wrapper. A named element
       is snapshotted without its ancestors' effects, so wrapper opacity is
       dropped during the transition (causing a hard jump at the end). Applied
       to the named element it is baked into the snapshot and cross-fades
       smoothly. */
    ::slotted([slot="visual"]) {
      opacity: 0.5;
      transform: scale(var(--_visual-scale, 1));
      transform-origin: top center;
      transition: transform var(--ark-duration-normal) var(--ark-ease-standard);
    }

    .meta {
      display: flex;
      flex-direction: column;
      max-width: 920px;
      position: relative;
      width: 100%;
    }

    /* Breadcrumbs, eyebrow and tags collapse away when the hero is stuck. The grid-rows
       1fr → 0fr trick animates the height smoothly (alongside the fade) and
       reclaims the space so the pinned header stays compact. */
    .meta-collapse {
      align-content: end;
      display: grid;
      grid-template-rows: minmax(0, 1fr);
      overflow: hidden;
      transition: grid-template-rows var(--ark-duration-normal) var(--ark-ease-standard);
    }

    .hero.is-stuck .meta-collapse {
      grid-template-rows: minmax(0, 0fr);
      opacity: 0;
      transition:
        grid-template-rows var(--ark-duration-normal) var(--ark-ease-standard),
        opacity var(--ark-duration-normal) var(--ark-ease-standard);
    }

    /* Keep the same grid track type so release can animate from any pull. */
    .hero.is-pulling .meta-collapse {
      grid-template-rows: minmax(0, var(--_pull-track));
      opacity: 1;
      transition: none;
    }

    /* Otherwise a taller, centered visual absorbs half the title movement. */
    .hero.is-pulling .visual {
      margin-block-end: var(--_pull-distance);
      transition: none;
    }

    .meta-collapse-inner {
      align-self: end;
      min-height: 0;
      height: max-content;
      display: flow-root;
    }

    ::slotted([slot="breadcrumbs"]) {
      display: block;
      margin-block-end: var(--ark-space-6);
    }

    .hero.is-stuck:not(.is-pulling) slot[name="breadcrumbs"] {
      visibility: hidden;
    }

    /* Label then a rule running to the end of the row — the same treatment as
       ark-badge's eyebrow variant and the homepage section headers. */
    .eyebrow {
      align-items: center;
      color: var(--ark-color-accent-strong);
      display: flex;
      font-family: var(--ark-font-mono);
      font-size: 0.6rem;
      gap: var(--ark-space-5);
      letter-spacing: 0.16em;
      margin-bottom: 20px;
    }

    .eyebrow::after {
      background: currentColor;
      content: "";
      flex: 1;
      height: 1px;
      opacity: 0.38;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 24px;
    }

    .title,
    ::slotted([slot="title"]) {
      color: var(--ark-color-text);
      font-family: var(--ark-font-display);
      font-size: clamp(1.8rem, 3vw, 2.8rem);
      font-weight: var(--ark-weight-medium);
      line-height: 1.12;
      margin: 0;
    }

    /* Only the pinned header clamps the title. Unstuck it is the top of the
       page and can afford however many lines the title runs to; pinned it is a
       label sitting on top of the article, and past --_title-lines it starts
       eating the reading area it is supposed to be labelling.

       The -webkit- prefixed box is the only form of line-clamp with universal
       support. The text stays whole in the DOM, so the accessible name and the
       page's h1 are unaffected by what the box hides.

       Keep the clearance outside the clipping box. End padding exposes
       the tops of letters from the line after the ellipsis. */
    .hero.is-stuck .title,
    .hero.is-stuck ::slotted([slot="title"]) {
      display: -webkit-box;
      margin-block-end: 0.16em;
      overflow: hidden;
      text-overflow: ellipsis;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: var(--_title-lines);
    }

    /* ── Responsive ─────────────────────────────────────────────────── */
    @media (max-width: 860px) {
      .hero {
        min-height: 200px;
        padding-block: calc(var(--_chrome-clearance) + var(--ark-space-2))
          var(--ark-space-5);
      }

      .hero.is-stuck {
        padding-block: var(--_chrome-clearance) var(--ark-space-3);
      }

      .visual {
        display: none;
      }
    }

    @media (max-width: 520px) {
      .meta {
        padding: 12px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .hero,
      .visual,
      .meta-collapse,
      .hero.is-stuck .meta-collapse {
        transition: none;
      }
    }
  `;

  // How far (px) the page scrolls past the hero's flow position before the
  // collapse engages. The hero pins at the very top of the viewport, and on
  // these pages it starts there, so it is pinned from the first frame — this
  // distance is what separates "at the top of the article" from "reading it",
  // and it is the collapse, not the pinning, that it gates.
  private static readonly _COLLAPSE_AFTER = 60;
  private static readonly _EXPAND_AFTER = 25;
  private static readonly _WHEEL_GAP = 150;

  override connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) this._setupStick();
  }

  protected override firstUpdated() {
    this._setupStick();
  }

  override disconnectedCallback() {
    window.removeEventListener("scroll", this._onScroll);
    window.removeEventListener("wheel", this._onWheel);
    window.removeEventListener("touchstart", this._onTouchStart);
    window.removeEventListener("touchend", this._resetPull);
    window.removeEventListener("touchcancel", this._resetPull);
    window.removeEventListener("keydown", this._onKeyDown);
    this._expand();
    this._lastWheel = -Infinity;
    this._restoreScrollAnchoring();
    this._heroResize?.disconnect();
    this._heroResize = null;
    this._visibilityObserver?.disconnect();
    this._visibilityObserver = null;
    this.removeAttribute("data-offscreen");
    this._setFullyVisible(false);
    if (pinnedBottomOwner === this._ownerToken) {
      document.documentElement.style.removeProperty(PINNED_BOTTOM_PROP);
      pinnedBottomOwner = null;
    }
    this._heroHeight = 0;
    this._stickTop = 0;
    this._publishedPinnedBottom = -1;
    this._sentinel = null;
    this._hero = null;
    super.disconnectedCallback();
  }

  private _setupStick() {
    this._sentinel = this.renderRoot.querySelector<HTMLElement>(".sentinel");
    this._hero = this.renderRoot.querySelector<HTMLElement>(".hero");
    this._visualEl = this.renderRoot.querySelector<HTMLElement>(".visual");
    if (!this._sentinel || !this._hero) return;

    this._disableScrollAnchoring();
    window.removeEventListener("scroll", this._onScroll);
    window.addEventListener("scroll", this._onScroll, { passive: true });

    window.addEventListener("wheel", this._onWheel, { passive: true });
    window.addEventListener("touchstart", this._onTouchStart, { passive: true });
    window.addEventListener("touchend", this._resetPull);
    window.addEventListener("touchcancel", this._resetPull);
    window.addEventListener("keydown", this._onKeyDown);

    // Border boxes include the animated padding but exclude the slide transform.
    // The sentinel's height tracks the configured sticky inset, even on resize.
    this._heroResize?.disconnect();
    this._heroResize = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const size = entry.borderBoxSize[0]?.blockSize;
        if (size === undefined) continue;
        if (entry.target === this._hero) this._heroHeight = size;
        if (entry.target === this._sentinel) this._stickTop = size;
      }
      this._publishPinnedBottom();
    });
    this._heroResize.observe(this._hero, { box: "border-box" });
    this._heroResize.observe(this._sentinel, { box: "border-box" });

    // Track actual visibility through reversals and reduced-motion transitions.
    // An edge touching the viewport can still count as intersecting.
    this._visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry || entry.target !== this._hero) return;
        this.toggleAttribute("data-offscreen", entry.intersectionRatio === 0);
        this._setFullyVisible(entry.intersectionRatio === 1);
      },
      { threshold: [Number.EPSILON, 1] },
    );
    this._visibilityObserver.observe(this._hero);

    this._lastScrollY = window.scrollY;
    this._hero.classList.remove("is-hidden");
    this._update();
  }

  // Notify the navigation on the final frame of a reveal, even if the user
  // keeps scrolling. The document also receives the change on disconnection.
  private _setFullyVisible(visible: boolean) {
    if (this.hasAttribute("data-fully-visible") === visible) return;
    this.toggleAttribute("data-fully-visible", visible);
    this.ownerDocument.dispatchEvent(new Event("ark-project-header:visibility-change"));
  }

  /**
   * Publish the pinned hero's bottom edge on `:root` so page CSS can scroll
   * content clear of it — `ark-accordion`'s `auto-scroll-when-expanded` on a case
   * study would otherwise park a trigger underneath the header. No stylesheet
   * could hardcode this: the collapsed hero measures ~220px with the visual
   * watermark, ~52px once the visual is dropped below 860px, and more again when
   * the title wraps. `0px` while unpinned leaves consumers on their own floor.
   */
  private _publishPinnedBottom() {
    if (!this._hero) return;
    const bottom = this._stuck ? Math.round(this._stickTop + this._heroHeight) : 0;
    if (
      bottom === this._publishedPinnedBottom &&
      pinnedBottomOwner === this._ownerToken
    ) {
      return;
    }

    this._publishedPinnedBottom = bottom;
    pinnedBottomOwner = this._ownerToken;
    document.documentElement.style.setProperty(
      PINNED_BOTTOM_PROP,
      `${bottom}px`,
    );
  }

  // Collapsing the pinned hero shrinks its in-flow box above the viewport. With
  // native scroll anchoring on (the default), the browser would compensate by
  // shifting the scroll position to keep visible content stable — and that shift
  // moves the sentinel back across the stuck threshold, creating a feedback loop
  // that flips the stuck state on and off. Disabling anchoring while the header
  // is mounted lets the content follow the collapse smoothly instead.
  private _anchoredRoot: HTMLElement | null = null;

  private _disableScrollAnchoring() {
    if (scrollAnchoringOwner === this._ownerToken) return;
    const root = document.documentElement;
    if (scrollAnchoringOwner === null) {
      scrollAnchoringRoot = root;
      previousOverflowAnchor = root.style.getPropertyValue("overflow-anchor");
      previousOverflowAnchorPriority = root.style.getPropertyPriority("overflow-anchor");
    }
    root.style.setProperty("overflow-anchor", "none");
    scrollAnchoringOwner = this._ownerToken;
    this._anchoredRoot = root;
  }

  private _restoreScrollAnchoring() {
    if (scrollAnchoringOwner === this._ownerToken && scrollAnchoringRoot) {
      const root = scrollAnchoringRoot;
      // An application may have changed the inline property while the header
      // was mounted. Restore our snapshot only while our own value is still in
      // place, so teardown does not overwrite that later change.
      if (
        root.style.getPropertyValue("overflow-anchor") === "none" &&
        root.style.getPropertyPriority("overflow-anchor") === ""
      ) {
        if (previousOverflowAnchor) {
          root.style.setProperty(
            "overflow-anchor",
            previousOverflowAnchor,
            previousOverflowAnchorPriority,
          );
        } else {
          root.style.removeProperty("overflow-anchor");
        }
      }
      scrollAnchoringOwner = null;
      scrollAnchoringRoot = null;
      previousOverflowAnchor = "";
      previousOverflowAnchorPriority = "";
    }
    this._anchoredRoot = null;
  }

  private _resetPull = () => {
    window.clearTimeout(this._wheelTimer);
    this._wheelPull = null;
    this._touch = null;
    window.removeEventListener("touchmove", this._onTouchMove);
    this._hero?.classList.remove("is-pulling");
    this._hero?.style.removeProperty("--_pull-track");
    this._hero?.style.removeProperty("--_pull-distance");
  };

  // Leave scrollable panels and dialogs in control of their own gestures.
  private _canPull(event: Event) {
    if (!this._stuck || window.scrollY > 0 || this._lastScrollY !== 0) return false;
    return !event.composedPath().some((target) =>
      target instanceof HTMLElement &&
      target !== document.scrollingElement &&
      target.scrollHeight > target.clientHeight &&
      /^(auto|scroll)$/.test(getComputedStyle(target).overflowY),
    );
  }

  // At the scroll boundary there are no more document scroll events. Only
  // accept gestures that *started* here, never the tail of the return trip.
  private _onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.defaultPrevented || !event.deltaY) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    // Browsers expose no wheel gesture boundary. Group momentum events until
    // there is a pause, including events arriving after scrollY reached zero.
    if (event.timeStamp - this._lastWheel > ArkProjectHeader._WHEEL_GAP) {
      if (this._wheelPull !== null) this._resetPull();
      this._wheelPull = this._canPull(event) ? 0 : null;
    }
    this._lastWheel = event.timeStamp;
    if (this._wheelPull === null) return;
    if (event.deltaY > 0) return this._resetPull();
    window.clearTimeout(this._wheelTimer);
    this._wheelTimer = window.setTimeout(this._resetPull, ArkProjectHeader._WHEEL_GAP);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    this._wheelPull -= event.deltaY * unit;
    this._pull(this._wheelPull);
  };

  private _onTouchStart = (event: TouchEvent) => {
    this._resetPull();
    if (event.touches.length !== 1 || !this._canPull(event)) return;
    this._touch = event.touches[0]!;
    window.addEventListener("touchmove", this._onTouchMove, { passive: false });
  };

  private _onTouchMove = (event: TouchEvent) => {
    if (!this._touch || event.touches.length !== 1 || event.defaultPrevented) return;
    const touch = event.touches[0]!;
    const distance = touch.clientY - this._touch.clientY;
    if (distance <= 0 || Math.abs(touch.clientX - this._touch.clientX) > distance) {
      this._resetPull();
      return;
    }
    if (event.cancelable) event.preventDefault();
    this._pull(distance);
  };

  private _onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat || event.defaultPrevented || event.target !== document.body) return;
    if (["ArrowUp", "Home", "PageUp"].includes(event.key)) this._expandAtTop();
  };

  private _pull(distance: number) {
    if (distance >= ArkProjectHeader._EXPAND_AFTER) return this._expandAtTop();
    if (!this._hero || window.scrollY > 0) return;
    const stack = this._hero.querySelector<HTMLElement>(".meta-collapse-inner")!;
    const fraction = Math.min(1, distance / Math.max(1, stack.scrollHeight));
    this._hero.style.setProperty("--_pull-track", `${fraction}fr`);
    this._hero.style.setProperty("--_pull-distance", `${distance}px`);
    this._hero.classList.add("is-pulling");
  }

  private _expandAtTop() {
    if (!this._stuck || !this._hero || window.scrollY > 0) return;
    this._expand();
    this._publishPinnedBottom();
  }

  private _expand() {
    this._resetPull();
    this._stuck = false;
    this._visualEl?.style.removeProperty("--_visual-scale");
    this._visualEl?.style.removeProperty("--_visual-collapsed-h");
    this._hero?.classList.remove("is-stuck");
  }

  // Coalesce scroll events into one read per frame.
  private _onScroll = () => {
    if (this._ticking) return;
    this._ticking = true;
    requestAnimationFrame(this._update);
  };

  private _update = () => {
    this._ticking = false;
    if (!this._sentinel || !this._hero) return;

    // The sentinel is not sticky, so its bottom edge tracks the hero's flow
    // position: it goes negative by exactly the distance scrolled past it.
    const bottom = this._sentinel.getBoundingClientRect().bottom;
    const engageAt = -ArkProjectHeader._COLLAPSE_AFTER;
    const wasStuck = this._stuck;
    const collapsing = !wasStuck && bottom <= engageAt;
    if (collapsing) {
      this._stuck = true;

      const thumbnail = this.querySelector('[slot="visual"]');
      if (thumbnail && this._visualEl) {
        const naturalH = thumbnail.getBoundingClientRect().height;
        const scale = naturalH > 0 && naturalH > 160 ? 160 / naturalH : 1;
        this._visualEl.style.setProperty("--_visual-scale", String(scale));
        this._visualEl.style.setProperty("--_visual-collapsed-h", "160px");
      }

      this._hero.classList.add("is-stuck");
    }

    // Accumulate fractional movement so smooth-scroll jitter cannot flip direction.
    const y = Math.max(0, window.scrollY);
    if (y > 0 && (this._wheelPull !== null || this._touch !== null)) {
      this._resetPull();
    }
    const delta = y - this._lastScrollY;
    if (!this._stuck || collapsing || y === 0 || Math.abs(delta) >= 2) {
      this._hero.classList.toggle("is-hidden", this._stuck && delta > 0);
      this._lastScrollY = y;
    }

    // Pinning can change without a resize. Reuse the last measured sizes.
    if (wasStuck !== this._stuck || this._publishedPinnedBottom === -1) {
      this._publishPinnedBottom();
    }
  };

  override render() {
    const hasTitleSlot = !!this.querySelector('[slot="title"]');

    return html`
      <span class="sentinel" aria-hidden="true"></span>
      <header class="hero" part="hero">
        <div class="visual">
          <slot name="visual"></slot>
        </div>

        <div class="meta">
          <div class="meta-collapse">
            <div class="meta-collapse-inner">
              <slot name="breadcrumbs"></slot>
              ${when(
                this.eyebrow,
                () => html`<div class="eyebrow">${this.eyebrow}</div>`,
              )}
              <div class="tags">
                <slot name="tag"></slot>
              </div>
            </div>
          </div>
          ${when(
            hasTitleSlot,
            () => html`<slot name="title"></slot>`,
            () => html`<h1 class="title">${this.heading}</h1>`,
          )}
        </div>
      </header>
    `;
  }
}

export const defineArkProjectHeader = () => {
  defineElement("ark-project-header", ArkProjectHeader);
};

declare global {
  interface HTMLElementTagNameMap {
    "ark-project-header": ArkProjectHeader;
  }
}
