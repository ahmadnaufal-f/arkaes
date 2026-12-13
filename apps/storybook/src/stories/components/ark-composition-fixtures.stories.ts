import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { toast } from "@arkaes/ui";

const meta = {
  title: "Tests/Browser Composition Fixtures",
  parameters: {
    layout: "centered",
    docs: { disable: true },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const DropdownInsideDialog = {
  render: () => html`
    <ark-dialog-root>
      <ark-dialog-trigger>
        <ark-button variant="primary">Open project filter</ark-button>
      </ark-dialog-trigger>
      <ark-dialog-portal>
        <ark-dialog-overlay></ark-dialog-overlay>
        <ark-dialog-content>
          <ark-dialog-close absolute></ark-dialog-close>
          <ark-dialog-title>Filter projects</ark-dialog-title>
          <ark-dialog-description>
            Choose the type of project to show.
          </ark-dialog-description>
          <div style="margin-top: var(--ark-space-5);">
            <ark-dropdown
              label="Filter by project type"
              placeholder="All projects"
            >
              <ark-dropdown-option value="">All projects</ark-dropdown-option>
              <ark-dropdown-option value="case-studies">Case studies</ark-dropdown-option>
              <ark-dropdown-option value="experiments">Experiments</ark-dropdown-option>
            </ark-dropdown>
          </div>
        </ark-dialog-content>
      </ark-dialog-portal>
    </ark-dialog-root>
  `,
} satisfies Story;

const carouselSlide = (title: string, href: string) => html`
  <article
    style="
      background: var(--ark-color-surface-muted);
      border: 1px solid var(--ark-color-border);
      border-radius: var(--ark-radius-md);
      display: flex;
      flex-direction: column;
      gap: var(--ark-space-4);
      justify-content: space-between;
      min-height: 200px;
      padding: var(--ark-space-5);
    "
  >
    <h3 style="margin: 0;">${title}</h3>
    <a href=${href}>View ${title}</a>
  </article>
`;

export const ResponsiveCarouselLinks = {
  render: () => html`
    <div style="padding: var(--ark-space-6) 0; width: min(100%, 960px);">
      <style>
        .composition-carousel {
          display: grid;
          gap: var(--ark-space-4);
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .composition-carousel[active] {
          display: block;
          --ark-carousel-item-width: calc(100% - var(--ark-space-12));
        }
      </style>
      <ark-carousel
        class="composition-carousel"
        breakpoint="700"
        label="Featured case studies"
        prev-label="Previous case study"
        next-label="Next case study"
      >
        ${carouselSlide("Project Alpha", "#project-alpha")}
        ${carouselSlide("Project Beta", "#project-beta")}
        ${carouselSlide("Project Gamma", "#project-gamma")}
      </ark-carousel>
    </div>
  `,
} satisfies Story;

const UPDATE_TOAST_ID = "composition-toast-update";

export const ToastUpdateWithSameId = {
  render: () => html`
    <div style="display: flex; gap: var(--ark-space-3); padding: 3rem;">
      <ark-button
        @click=${() =>
          toast.loading("Uploading the report…", {
            id: UPDATE_TOAST_ID,
            heading: "Uploading",
            duration: 0,
          })}
      >
        Start upload
      </ark-button>
      <ark-button
        variant="secondary"
        @click=${() =>
          toast.success("The report is ready.", {
            id: UPDATE_TOAST_ID,
            heading: "Upload complete",
            duration: 0,
          })}
      >
        Finish upload
      </ark-button>
      <ark-toaster></ark-toaster>
    </div>
  `,
} satisfies Story;
