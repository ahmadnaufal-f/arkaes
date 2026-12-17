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

it("preserves summary, heading and native control relationships in the sketchbook variant", async () => {
  const { item } = await mount();
  const icon = item.shadowRoot!.querySelector("svg")!;
  expect(icon.querySelector("path")?.namespaceURI).toBe(icon.namespaceURI);

  item.variant = "sketchbook";
  item.headingLevel = 3;
  const summary = document.createElement("p");
  summary.slot = "summary";
  summary.textContent = "Always visible";
  item.append(summary);
  await item.updateComplete;

  const root = item.shadowRoot!;
  const trigger = root.querySelector<HTMLButtonElement>(".trigger")!;
  const panel = root.querySelector(".body-clip")!;
  const summarySlot = root.querySelector<HTMLSlotElement>('slot[name="summary"]')!;
  expect(trigger.parentElement?.getAttribute("aria-level")).toBe("3");
  expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.getAttribute("aria-labelledby")).toBe(trigger.id);
  expect(summarySlot.assignedElements()).toEqual([summary]);
  expect(panel.contains(summarySlot)).toBe(false);
  expect(panel.hasAttribute("inert")).toBe(true);
  const sketchIcon = root.querySelector("svg")!;
  expect([...sketchIcon.querySelectorAll("path")].map((path) => path.namespaceURI)).toEqual([
    sketchIcon.namespaceURI,
    sketchIcon.namespaceURI,
  ]);

  let toggled: boolean | undefined;
  item.addEventListener("ark-accordion:toggle", (event) => {
    toggled = (event as CustomEvent<{ open: boolean }>).detail.open;
  });
  trigger.click();
  await item.updateComplete;
  expect(toggled).toBe(true);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(panel.hasAttribute("inert")).toBe(false);
});
