import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { browserFormsRegistrationUrl } from "./browser-forms-registration";

const meta = {
  title: "Browser/Forms Fixture",
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const NativeFormAndAccordion = {
  render: () => html`
    <main
      data-browser-registration-module=${browserFormsRegistrationUrl}
      style="display: grid; gap: 3rem; max-width: 640px; padding: 2rem;"
    >
      <form id="native-form" style="display: grid; gap: 1rem;">
        <ark-checkbox name="marketing" value="yes" checked label="Receive updates"></ark-checkbox>
        <ark-toggle name="notify" value="yes" label="Enable notifications"></ark-toggle>
        <div style="display: flex; gap: 0.75rem;">
          <button type="submit">Submit form</button>
          <button type="reset">Reset form</button>
        </div>
        <output id="submission-result" aria-live="polite"></output>
      </form>

      <ark-accordion id="tab-order" type="multiple">
        <ark-accordion-item heading="First section">
          <button type="button">First section action</button>
        </ark-accordion-item>
        <ark-accordion-item heading="Second section">
          <button type="button">Second section action</button>
        </ark-accordion-item>
      </ark-accordion>
    </main>
  `,
} satisfies Story;
