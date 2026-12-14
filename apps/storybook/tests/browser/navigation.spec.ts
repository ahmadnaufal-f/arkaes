import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test("mobile carousel with peeking slides", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await story(page, "components-ark-carousel--peeking-slides");

  const carousel = page.getByRole("group", { name: "Selected projects" });
  await expect(carousel).toHaveAttribute("active", "");
  await expect(carousel.locator("article")).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Next project" })).toBeVisible();
  await expect(page.getByText("Virtual Home TV")).toBeVisible();

  await capture(page, "carousel-peeking-slides-mobile");
});

test("desktop navigation scrolled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page, "components-ark-navigation--scrolled");

  const navigation = page.locator("ark-navigation-root");
  // The fixed header derives its state from the real scroll position.
  await page.addStyleTag({ content: "html { min-height: 200vh !important; }" });
  await page.evaluate(() => window.scrollTo({ top: 48, behavior: "instant" }));
  await expect(navigation).toHaveAttribute("scrolled", "");
  await expect(page.getByRole("link", { name: "Writing" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Let's Talk" })).toBeVisible();

  await navigation.evaluate(async (header) => {
    // Wait for the compact bar and its shadow DOM transitions to finish.
    const animations = [
      ...header.getAnimations({ subtree: true }),
      ...header.shadowRoot!.getAnimations(),
    ];
    await Promise.all(animations.map((animation) => animation.finished));
  });
  await capture(page, "navigation-scrolled-desktop");
});

for (const { layout, width, height } of [
  { layout: "mobile", width: 390, height: 844 },
  { layout: "desktop", width: 1280, height: 800 },
]) {
  test(`${layout} navigation with immersive pills`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await story(page, "components-ark-navigation--immersive");

    const navigation = page.locator("ark-navigation-root");
    await expect(page.getByRole("link", { name: "Arkaes home" })).toBeVisible();
    await page.addStyleTag({ content: "html { min-height: 200vh !important; }" });
    await page.evaluate(() => window.scrollTo({ top: 120, behavior: "instant" }));
    await expect(navigation).toHaveAttribute("immersive", "");
    // The pills briefly hide while scrolling and return once the page settles.
    await expect(navigation).not.toHaveAttribute("immersive-hidden", "");

    await capture(page, `navigation-immersive-${layout}`);
  });
}
