import { serveFonts } from "./fonts";
import { expect, type Page } from "@playwright/test";

export async function story(page: Page, id: string) {
  await serveFonts(page);
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  await expect(page.locator("#storybook-root > *").first()).toBeAttached();
}

export async function openDropdown(page: Page) {
  await story(page, "primitives-ark-dropdown--default");
  const combo = page.getByRole("combobox", { name: "Filter by category" });
  await combo.press("Enter");
  await expect(combo).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("option", { name: "All work" })).toBeVisible();
  return combo;
}

export async function openDialog(page: Page) {
  await story(page, "components-ark-dialog--default");
  const trigger = page.getByRole("button", { name: "Open Dialog (Portal)" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Dialog with Portal" });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  return { trigger, dialog, close };
}
