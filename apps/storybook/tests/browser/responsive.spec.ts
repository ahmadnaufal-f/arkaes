import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test.use({ viewport: { width: 390, height: 844 } });

test("breadcrumbs narrow long title on mobile", async ({ page }) => {
  await story(page, "components-ark-breadcrumbs--narrow-with-long-title");
  await expect(page.getByText("Designing a simpler weekly review for Milk Pumping Tracker")).toBeVisible();
  await capture(page, "mobile-breadcrumbs-narrow-long-title");
});

test("slotted hero on mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page, "components-ark-hero--slotted");
  await expect(page.getByRole("heading", { name: "Compose the message your product needs." })).toBeVisible();
  await expect(page.getByText("Custom visual")).toBeVisible();
  await capture(page, "mobile-hero-slotted");
});

test("page header default on mobile", async ({ page }) => {
  await story(page, "patterns-ark-page-header--default");
  await expect(page.getByRole("heading", { name: "Selected work, by context and expertise." })).toBeVisible();
  await capture(page, "mobile-page-header-default");
});

test("project header default on mobile", async ({ page }) => {
  await story(page, "patterns-ark-project-header--default");
  await expect(page.getByRole("heading", { name: "A performance-focused interface system." })).toBeVisible();
  await expect(page.getByText("TypeScript")).toBeVisible();
  await capture(page, "mobile-project-header-default");
});
