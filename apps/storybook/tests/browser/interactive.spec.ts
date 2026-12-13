import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test("radio group", async ({ page }) => {
  await story(page, "primitives-ark-radio--with-radio-group");
  const group = page.getByRole("radiogroup", { name: "Choose a service" });
  await expect(group).toBeVisible();
  await expect(page.getByText("Design System")).toBeVisible();
  await expect(page.getByText("Frontend Engineering")).toBeVisible();
  await capture(page, "radio-group", page.locator("#storybook-root"));
});

test("toggle states", async ({ page }) => {
  await story(page, "primitives-ark-toggle--states");
  await expect(page.getByText("Unchecked")).toBeVisible();
  await expect(page.getByText("Disabled (on)")).toBeVisible();
  await capture(page, "toggle-states", page.locator("#storybook-root"));
});

test("many options dropdown expanded", async ({ page }) => {
  await story(page, "primitives-ark-dropdown--many-options");
  const dropdown = page.getByRole("combobox", { name: "Filter by expertise" });
  await dropdown.press("Enter");
  await expect(dropdown).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("option", { name: "All expertise" })).toBeVisible();
  await expect(page.getByRole("option", { name: /Accessibility Engineering/ })).toBeVisible();
  await capture(page, "dropdown-many-options-expanded");
});

test("single mode accordion expanded", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page, "components-ark-accordion--single-mode");
  const trigger = page.getByRole("button", { name: "What is a design system?" });
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/collection of reusable components/)).toBeVisible();
  await capture(page, "accordion-single-mode-expanded", page.locator("#storybook-root"));
});

test("toast variants visible", async ({ page }) => {
  await story(page, "components-ark-toast--variants");
  const toasts = page.locator("ark-toast");
  await expect(toasts).toHaveCount(6);
  await expect(page.getByText("The loading variant of ark-toast.")).toBeVisible();
  await capture(page, "toast-variants");
});
