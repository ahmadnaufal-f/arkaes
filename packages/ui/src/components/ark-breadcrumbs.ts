import { css, html, LitElement, nothing } from "lit";
import { defineElement } from "../define-element";

export interface ArkBreadcrumbItem {
  label: string;
  href?: string;
}

/**
 * Shows the path from a parent page to the current page. The last item is
 * always displayed as plain text and marked as the current page.
 *
 * @summary Breadcrumb navigation with wrapping labels.
 */
export class ArkBreadcrumbs extends LitElement {
  static override properties = {
    items: { type: Array },
    label: { type: String },
  };

  static override styles = css`
    :host {
      display: block;
    }

    ol {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--ark-space-1) var(--ark-space-2);
      list-style: none;
      margin: 0;
      padding: 0;
      color: var(--ark-color-text);
      font-family: var(--ark-font-sans);
      font-size: var(--ark-text-sm);
      line-height: var(--ark-leading-normal);
    }

    li {
      align-items: baseline;
      display: flex;
      gap: var(--ark-space-2);
      max-inline-size: 100%;
      min-inline-size: 0;
    }

    .separator {
      color: var(--ark-color-text-muted);
      user-select: none;
    }

    .label {
      overflow-wrap: anywhere;
    }

    a {
      align-content: center;
      border-radius: var(--ark-radius-xs);
      box-sizing: border-box;
      color: var(--ark-color-accent-strong);
      min-block-size: calc(var(--ark-space-6) + var(--ark-space-1));
      padding-inline: var(--ark-space-1);
      text-decoration: underline;
      text-decoration-color: color-mix(in srgb, currentColor 60%, transparent);
      text-underline-offset: 0.23em;
    }

    a:hover {
      text-decoration-color: currentColor;
    }

    a:focus-visible {
      outline: 2px solid var(--ark-color-focus);
      outline-offset: -2px;
    }

    [aria-current="page"] {
      font-weight: var(--ark-weight-medium);
    }

    @media (pointer: coarse) {
      a {
        min-block-size: calc(var(--ark-space-10) + var(--ark-space-1));
        min-inline-size: min(100%, calc(var(--ark-space-10) + var(--ark-space-1)));
        text-align: center;
      }
    }
  `;

  /** Ordered from the top-level page to the current page. */
  items: readonly ArkBreadcrumbItem[] = [];

  /** Accessible name for the navigation landmark. */
  label = "Breadcrumb";

  override render() {
    const items = Array.isArray(this.items)
      ? this.items.filter((item) => typeof item?.label === "string" && item.label.trim())
      : [];
    if (!items.length) return nothing;

    return html`
      <nav aria-label=${this.label}>
        <ol role="list">
          ${items.map(({ label, href }, index) => {
            const current = index === items.length - 1;
            return html`
              <li>
                ${index > 0 ? html`<span class="separator" aria-hidden="true">›</span>` : nothing}
                ${href && !current
                  ? html`<a class="label" href=${href}>${label}</a>`
                  : html`<span class="label" aria-current=${current ? "page" : nothing}>${label}</span>`}
              </li>
            `;
          })}
        </ol>
      </nav>
    `;
  }
}

export const defineArkBreadcrumbs = () => {
  defineElement("ark-breadcrumbs", ArkBreadcrumbs);
};

declare global {
  interface HTMLElementTagNameMap {
    "ark-breadcrumbs": ArkBreadcrumbs;
  }
}
