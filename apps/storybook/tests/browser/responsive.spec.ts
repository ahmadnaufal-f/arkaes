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

test("pinned project title clips exactly two lines on mobile", async ({ page }) => {
  await story(page, "patterns-ark-project-header--default");
  const header = page.locator("ark-project-header");
  const heading = "Leading SmartThings Find for iOS Through Changing Requirements";
  await header.evaluate((element, text) => element.setAttribute("heading", text), heading);
  const title = header.getByRole("heading", { name: heading });
  await expect(title).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const lines = () => title.evaluate((element) =>
    element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight),
  );
  expect(await lines()).toBeGreaterThan(2);

  await header.evaluate((element) => {
    const spacer = document.createElement("div");
    spacer.style.height = "200vh";
    element.after(spacer);
    window.scrollTo({ top: 600, behavior: "instant" });
  });
  await expect.poll(lines).toBeCloseTo(2, 1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(title).toBeInViewport();
  expect(await lines()).toBeCloseTo(2, 1);
  await page.mouse.wheel(0, -300);
  await expect.poll(lines).toBeGreaterThan(2);
});
