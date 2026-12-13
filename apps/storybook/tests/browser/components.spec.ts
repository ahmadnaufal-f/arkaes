import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test("badge sizes", async ({ page }) => {
  await story(page, "primitives-ark-badge--sizes");
  await expect(page.locator("ark-badge")).toHaveCount(3);
  await expect(page.getByText("Small")).toBeVisible();
  await expect(page.getByText("Medium")).toBeVisible();
  await expect(page.getByText("Large")).toBeVisible();
  await capture(page, "badge-sizes", page.locator("#storybook-root"));
});

test("chip all variants", async ({ page }) => {
  await story(page, "primitives-ark-chip--all-variants");
  await expect(page.locator("ark-chip")).toHaveCount(6);
  for (const label of ["Default", "Primary", "Emerging", "Accent", "Learning", "Small"]) {
    await expect(page.locator("#storybook-root").getByText(label, { exact: true })).toBeVisible();
  }
  await capture(page, "chip-all-variants", page.locator("#storybook-root"));
});

test("project card", async ({ page }) => {
  await story(page, "components-ark-card--project");
  await expect(page.getByText("Quiet systems for sharp work")).toBeVisible();
  await expect(page.getByRole("button", { name: "Inspect Component" })).toBeVisible();
  await capture(page, "card-project", page.locator("#storybook-root"));
});

test("empty state with action", async ({ page }) => {
  await story(page, "primitives-ark-empty--with-action");
  await expect(page.getByText("Nothing matches just yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset filters" })).toBeVisible();
  await capture(page, "empty-with-action", page.locator("#storybook-root"));
});
