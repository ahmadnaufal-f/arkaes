import { expect, test } from "@playwright/test";
import { story } from "./stories";

test("forced-colors preserves keyboard focus and button operation", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "primitives-ark-button--primary");

  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);

  const button = page.getByRole("button", { name: "View all case studies" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveJSProperty("tabIndex", 0);

  const focusStyle = await button.evaluate((control) => {
    const style = getComputedStyle(control);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(focusStyle).toEqual({ outlineStyle: "solid", outlineWidth: "2px" });
});

test("reduced-motion removes accordion transitions", async ({ page }) => {
  await story(page, "components-ark-accordion--with-accordion-root");
  const panelClip = page.locator("ark-accordion-item .body-clip").first();

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  await expect
    .poll(() => panelClip.evaluate((element) => getComputedStyle(element).transitionDuration))
    .toBe("0s");

  const trigger = page.getByRole("button", { name: "What is a design system?" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
});

test("mobile navigation reflows and remains keyboard operable at 320 CSS pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await story(page, "components-ark-navigation--default");

  const open = page.getByRole("button", { name: "Open menu" });
  await expect(open).toBeVisible();
  await open.focus();
  await page.keyboard.press("Enter");

  const close = page.getByRole("button", { name: "Close menu" });
  await expect(close).toBeVisible();
  await expect(page.getByRole("link", { name: "Case Studies" }).last()).toBeFocused();
  await expect
    .poll(() => page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ))
    .toBe(true);

  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});
