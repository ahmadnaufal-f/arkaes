import { afterEach, describe, expect, it } from "vitest";
import "../../register/ark-accordion";
import { ArkAccordionItem } from "../ark-accordion";

let item: ArkAccordionItem | null = null;

afterEach(() => {
  item?.remove();
  item = null;
});

async function mount(open = false) {
  item = document.createElement("ark-accordion-item") as ArkAccordionItem;
  item.open = open;
  const field = document.createElement("button");
  field.textContent = "Inside";
  item.append(field);
  document.body.append(item);
  await item.updateComplete;
  return { item, field };
}

describe("ArkAccordionItem accessibility", () => {
  it("makes a closed panel inert", async () => {
    const { item } = await mount();

    expect(item.shadowRoot!.querySelector(".body-clip")!.hasAttribute("inert")).toBe(true);

    item.open = true;
    await item.updateComplete;
    expect(item.shadowRoot!.querySelector(".body-clip")!.hasAttribute("inert")).toBe(false);
  });

  it("returns focus to the trigger when a focused panel is collapsed", async () => {
    const { item, field } = await mount(true);
    field.focus();
    expect(document.activeElement).toBe(field);

    item.open = false;
    await item.updateComplete;

    expect(item.shadowRoot!.activeElement).toBe(item.shadowRoot!.querySelector(".trigger"));
  });

  it("disables local transitions for reduced motion", () => {
    expect(ArkAccordionItem.styles.cssText).toContain(
      "@media (prefers-reduced-motion: reduce)",
    );
  });
});
