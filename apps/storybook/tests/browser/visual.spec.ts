import { expect, test, type Page } from "@playwright/test";
import { checkFonts } from "./fonts";
import { openDialog, openDropdown, story } from "./stories";

async function capture(page: Page, name: string) {
  await checkFonts(page);
  await expect(page).toHaveScreenshot(name + ".png");
}

test("button states", async ({ page }) => {
  await story(page, "primitives-ark-button--states");
  await expect(page.getByRole("button", { name: "Unavailable" }).first()).toBeVisible();
  await expect(page.getByText("Saving").first()).toBeVisible();
  await capture(page, "button-states");
});

test("invalid input", async ({ page }) => {
  await story(page, "primitives-ark-input--invalid");
  await expect(page.getByRole("alert")).toBeVisible();
  await capture(page, "input-invalid");
});

test("open dropdown", async ({ page }) => {
  await openDropdown(page);
  await capture(page, "dropdown-open");
});

test("open dialog", async ({ page }) => {
  await openDialog(page);
  await capture(page, "dialog-open");
});

test("desktop navigation CTA focus", async ({ page }) => {
  await story(page, "components-ark-navigation--default");
  const cta = page.getByRole("link", { name: "Let's Talk" });
  await expect(cta).toBeVisible();
  await page.getByRole("link", { name: "Writing" }).press("Tab");
  await expect(cta).toBeFocused();
  await capture(page, "navigation-focus");
});

test("mobile navigation drawer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await story(page, "components-ark-navigation--default");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await capture(page, "navigation-drawer");
});
