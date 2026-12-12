import { afterEach, describe, expect, it } from "vitest";
import "../../register/ark-input";

afterEach(() => document.body.replaceChildren());

describe("ark-input accessibility", () => {
  it("references only the message that is rendered", async () => {
    const field = document.createElement("ark-input");
    field.invalid = true;
    field.hint = "Use your work email";
    document.body.append(field);
    await field.updateComplete;

    const input = field.shadowRoot!.querySelector("input")!;
    expect(input.hasAttribute("aria-describedby")).toBe(false);

    field.error = "Enter an email address";
    await field.updateComplete;
    const id = input.getAttribute("aria-describedby")!;
    expect(field.shadowRoot!.getElementById(id)?.textContent?.trim()).toBe(field.error);
  });

  it("disables the password reveal button with the field", async () => {
    const field = document.createElement("ark-input");
    field.setAttribute("type", "password");
    field.disabled = true;
    document.body.append(field);
    await field.updateComplete;

    const reveal = field.shadowRoot!.querySelector("button")!;
    expect(reveal.disabled).toBe(true);
    field.disabled = false;
    await field.updateComplete;
    expect(reveal.disabled).toBe(false);
  });
});
