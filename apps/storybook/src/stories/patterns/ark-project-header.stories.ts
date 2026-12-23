import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";

type ProjectHeaderArgs = {
  eyebrow: string;
  heading: string;
};

const placeholderVisual = html`
  <div
    slot="visual"
    style="
      aspect-ratio: 4 / 3;
      background: linear-gradient(145deg, var(--ark-color-blush-light), var(--ark-color-sage-light));
      width: 100%;
    "
  ></div>
`;

const renderHeader = ({ eyebrow, heading }: ProjectHeaderArgs) => html`
  <ark-project-header eyebrow=${eyebrow} heading=${heading}>
    ${placeholderVisual}
    <ark-chip slot="tag">Lit</ark-chip>
    <ark-chip slot="tag">Astro</ark-chip>
    <ark-chip slot="tag">TypeScript</ark-chip>
  </ark-project-header>
`;

const meta = {
  args: {
    eyebrow: "Case Study",
    heading: "A performance-focused interface system.",
  },
  component: "ark-project-header",
  parameters: {
    docs: {
      description: {
        component: `
Sticky case-study / project header. It pins flush with the top of the viewport and lets the fixed site nav float over it, so the room for that chrome is held as start padding inside the hero (\`--ark-project-header-chrome-clearance\`, default \`86px\`). There is no nav in this canvas, so that clearance reads as empty space above the eyebrow.

Scrolling 60px past the header collapses it: the eyebrow and tags fold away and the visual shrinks.

The pinned header slides out of view on downward scroll and stays hidden until you scroll up. At the top, a separate upward scroll pulls the header down pixel for pixel. It slides fully open at 25px or returns to compact if released earlier. This canvas does not scroll.
        `,
      },
    },
  },
  render: renderHeader,
  title: "Patterns/Ark Project Header",
} satisfies Meta<ProjectHeaderArgs>;

export default meta;
type Story = StoryObj<ProjectHeaderArgs>;

export const Default = {} satisfies Story;

export const WithoutTags = {
  render: ({ eyebrow, heading }: ProjectHeaderArgs) => html`
    <ark-project-header eyebrow=${eyebrow} heading=${heading}>
      ${placeholderVisual}
    </ark-project-header>
  `,
} satisfies Story;
