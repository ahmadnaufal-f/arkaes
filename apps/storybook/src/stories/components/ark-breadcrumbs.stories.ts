import type { ArkBreadcrumbItem } from "@arkaes/ui";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";

type BreadcrumbArgs = {
  items: readonly ArkBreadcrumbItem[];
};

const items = [
  { label: "Home", href: "https://arkaes.dev/" },
  { label: "Projects", href: "https://arkaes.dev/projects" },
  { label: "Milk Pumping Tracker" },
] satisfies ArkBreadcrumbItem[];

const meta = {
  title: "Components/Ark Breadcrumbs",
  component: "ark-breadcrumbs",
  args: { items },
  render: ({ items }) => html`<ark-breadcrumbs .items=${items}></ark-breadcrumbs>`,
} satisfies Meta<BreadcrumbArgs>;

export default meta;
type Story = StoryObj<BreadcrumbArgs>;

export const Default = {} satisfies Story;

export const NarrowWithLongTitle = {
  args: {
    items: [
      ...items.slice(0, -1),
      { label: "Designing a simpler weekly review for Milk Pumping Tracker" },
    ],
  },
  render: ({ items }) => html`
    <div style="width: min(18rem, calc(100vw - var(--ark-space-8)))">
      <ark-breadcrumbs .items=${items}></ark-breadcrumbs>
    </div>
  `,
} satisfies Story;

export const InProjectHeader = {
  parameters: { layout: "fullscreen" },
  render: ({ items }) => html`
    <ark-project-header
      eyebrow="Side project"
      heading="Milk Pumping Tracker"
      style="--site-content-padding: var(--ark-space-6); --ark-project-header-chrome-clearance: 0px"
    >
      <ark-breadcrumbs slot="breadcrumbs" .items=${items}></ark-breadcrumbs>
      <ark-chip slot="tag">React</ark-chip>
      <ark-chip slot="tag">Vite</ark-chip>
      <ark-chip slot="tag">Firebase</ark-chip>
      <ark-chip slot="tag">OpenAI API</ark-chip>
      <ark-chip slot="tag">TypeScript</ark-chip>
    </ark-project-header>
  `,
} satisfies Story;
