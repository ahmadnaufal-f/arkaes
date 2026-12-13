import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test("markdown heading styles", async ({ page }) => {
  await story(page, "components-ark-markdown--all-heading-styles");

  const root = page.locator("#storybook-root");
  await expect(root.locator("section")).toHaveCount(3);
  await expect(root.getByText("article", { exact: true })).toBeVisible();
  await expect(root.getByText("section", { exact: true })).toBeVisible();
  await expect(root.getByText("flat", { exact: true })).toBeVisible();
  await capture(page, "markdown-all-heading-styles", root);
});

test("markdown article", async ({ page }) => {
  await story(page, "components-ark-markdown--article");

  const root = page.locator("#storybook-root");
  await expect(root.getByRole("heading", { level: 1, name: "Designing in the open" })).toBeVisible();
  await expect(root.getByRole("heading", { level: 3, name: "Reading measure" })).toBeVisible();
  await expect(root.locator("pre code")).toContainText('headings: "article"');
  await capture(page, "markdown-article", root);
});

test("table of contents shows every heading level", async ({ page }) => {
  await story(page, "components-ark-table-of-contents--all-heading-levels");

  const root = page.locator("#storybook-root");
  await expect(root.getByRole("heading", { level: 1, name: "Design tokens that survive a redesign" })).toBeVisible();
  const toc = root.locator("ark-table-of-contents");
  await expect(toc).toBeVisible();
  for (const title of [
    "Name the intent",
    "Semantic tokens",
    "Example with a muted label",
    "Check the surface",
    "Check hover and focus too",
    "Component aliases",
    "Roll out one surface",
    "Audit the exceptions",
    "Review the result",
  ]) {
    await expect(toc.getByRole("link", { name: title })).toBeVisible();
  }
  await capture(page, "table-of-contents-all-heading-levels", root);
});

test("featured media card", async ({ page }) => {
  await story(page, "patterns-ark-media-card--featured");

  const root = page.locator("#storybook-root");
  await expect(root.getByRole("link", { name: /Interface Performance System/ })).toBeVisible();
  await expect(root.getByText("Æ", { exact: true })).toBeVisible();
  await expect(root.getByText("Performance", { exact: true })).toBeVisible();
  await expect(root.getByText("UI Architecture", { exact: true })).toBeVisible();
  await capture(page, "media-card-featured", root);
});
