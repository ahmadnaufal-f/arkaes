import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";

type OutlineArgs = { maxDepth: number };

const meta = {
  title: "Components/Ark Table of Contents",
  component: "ark-table-of-contents",
  parameters: { layout: "fullscreen" },
  args: { maxDepth: 4 },
  argTypes: {
    maxDepth: { control: { type: "select" }, options: [2, 3, 4, 5, 6] },
  },
  render: ({ maxDepth }, { id }) => {
    const contentId = `${id}-article`;
    return html`
      <style>
        .outline-example {
          margin-inline: auto;
          max-width: var(--ark-container-lg);
          padding: var(--ark-space-8);
        }

        .outline-example .columns { display: grid; }
        .outline-example ark-table-of-contents { margin-block: var(--ark-space-5); }
        .outline-example ark-markdown h2 { margin-block-start: var(--ark-space-8); }
        .outline-example ark-markdown :is(h2, h3, h4, h5, h6) {
          scroll-margin-top: var(--ark-space-6);
        }

        @media (min-width: 901px) {
          .outline-example .columns {
            align-items: start;
            grid-template-columns: minmax(0, var(--ark-measure-md)) minmax(12rem, 15rem);
            gap: var(--ark-space-10);
          }

          .outline-example ark-table-of-contents {
            grid-area: 1 / 2;
            inset-block-start: var(--ark-space-6);
            position: sticky;
          }

          .outline-example ark-markdown { grid-area: 1 / 1; }
        }
      </style>
      <article class="outline-example">
        <h1>Design tokens that survive a redesign</h1>
        <div class="columns">
          <ark-table-of-contents
            for=${contentId}
            max-depth=${maxDepth}
            min-sections="3"
          ></ark-table-of-contents>
          <ark-markdown id=${contentId} heading-style="article">
            <h2 class="ark-md-heading" id=${`${id}-intent`}>Name the intent</h2>
            <p>A background and a muted label play different roles even if they share a color.</p>
            <h3 class="ark-md-heading" id=${`${id}-semantic`}>Semantic tokens</h3>
            <p>A semantic token describes where a value belongs as the palette evolves.</p>
            <h4 class="ark-md-heading" id=${`${id}-label`}>Example with a muted label</h4>
            <p>A card caption and a breadcrumb can share a token at the same visual priority.</p>
            <h5 class="ark-md-heading" id=${`${id}-surface`}>Check the surface</h5>
            <p>Judge text contrast against the surface it actually sits on.</p>
            <h6 class="ark-md-heading" id=${`${id}-states`}>Check hover and focus too</h6>
            <p>Review foreground, background, and focus whenever a state changes.</p>
            <h3 class="ark-md-heading" id=${`${id}-aliases`}>Component aliases</h3>
            <p>Add an alias if the component needs a stable override.</p>
            <h2 class="ark-md-heading" id=${`${id}-rollout`}>Roll out one surface</h2>
            <p>Start on a page that uses several shared components.</p>
            <h3 class="ark-md-heading" id=${`${id}-audit`}>Audit the exceptions</h3>
            <p>Record where a token needs an override and why it belongs there.</p>
            <h2 class="ark-md-heading" id=${`${id}-review`}>Review the result</h2>
            <p>Compare legibility, hierarchy, and focus across the old and new palettes.</p>
          </ark-markdown>
        </div>
      </article>
    `;
  },
} satisfies Meta<OutlineArgs>;

export default meta;
type Story = StoryObj<OutlineArgs>;

export const Default = {} satisfies Story;
export const AllHeadingLevels = { args: { maxDepth: 6 } } satisfies Story;
