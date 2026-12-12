import { afterEach, describe, expect, it, vi } from "vitest";
import "../../register/ark-radio";
import type { ArkRadio } from "../ark-radio";
import type { ArkRadioGroup } from "../ark-radio-group";

let group: ArkRadioGroup | null = null;

afterEach(() => {
  group?.remove();
  group = null;
});

async function mountGroup() {
  if (!HTMLElement.prototype.attachInternals) {
    Object.defineProperty(HTMLElement.prototype, "attachInternals", {
      configurable: true,
      value: () => ({ setFormValue: () => undefined }),
    });
  }
  group = document.createElement("ark-radio-group") as ArkRadioGroup;
  const first = document.createElement("ark-radio") as ArkRadio;
  first.value = "first";
  const second = document.createElement("ark-radio") as ArkRadio;
  second.value = "second";
  group.append(first, second);
  document.body.append(group);
  await group.updateComplete;
  await Promise.all([first.updateComplete, second.updateComplete]);
  return { group, first, second };
}

describe("ark-radio-group", () => {
  it("restores the selected radio as the tab stop after re-enabling the group", async () => {
    const { group, first, second } = await mountGroup();
    group.value = "second";
    group.disabled = true;
    await group.updateComplete;
    await Promise.all([first.updateComplete, second.updateComplete]);
    expect(first.tabbable).toBe(false);
    expect(second.tabbable).toBe(false);

    group.disabled = false;
    await group.updateComplete;
    await Promise.all([first.updateComplete, second.updateComplete]);
    expect(first.tabbable).toBe(false);
    expect(second.tabbable).toBe(true);
  });

  it("emits one bubbling input and change event per selection", async () => {
    const { group, first } = await mountGroup();
    const input = vi.fn();
    const change = vi.fn();
    group.addEventListener("input", input);
    group.addEventListener("change", change);

    first.shadowRoot!.querySelector(".root")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, composed: true }),
    );
    await group.updateComplete;

    expect(group.value).toBe("first");
    expect(input).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("moves the tab stop to an enabled radio when the selected radio is disabled", async () => {
    const { group, first, second } = await mountGroup();
    group.value = "first";
    await group.updateComplete;
    await Promise.all([first.updateComplete, second.updateComplete]);
    expect(first.shadowRoot!.querySelector(".root")!.getAttribute("tabindex")).toBe("0");
    expect(second.shadowRoot!.querySelector(".root")!.getAttribute("tabindex")).toBe("-1");

    first.disabled = true;
    await Promise.resolve();
    await Promise.all([first.updateComplete, second.updateComplete]);

    expect(second.shadowRoot!.querySelector(".root")!.getAttribute("tabindex")).toBe("0");
  });
});
