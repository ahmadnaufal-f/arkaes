import { expect, test } from "@playwright/test";
import { story } from "./stories";

test("dropdown inside a portal dialog can be opened and selected", async ({ page }) => {
  await story(page, "tests-browser-composition-fixtures--dropdown-inside-dialog");

  const trigger = page.getByRole("button", { name: "Open project filter" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Filter projects" });
  await expect(dialog).toBeVisible();

  const dropdown = dialog.getByRole("combobox", { name: "Filter by project type" });
  await dropdown.press("Enter");
  await expect(dropdown).toHaveAttribute("aria-expanded", "true");
  const caseStudies = dialog.getByRole("option", { name: "Case studies" });
  await expect(caseStudies).toBeVisible();
  await caseStudies.click();

  await expect(dropdown).toHaveText("Case studies");
  await expect(dropdown).toHaveAttribute("aria-expanded", "false");
  await expect(dialog).toBeVisible();

  await dropdown.press("Enter");
  await expect(dropdown).toHaveAttribute("aria-expanded", "true");
  await dropdown.press("Escape");
  await expect(dropdown).toHaveAttribute("aria-expanded", "false");
  await expect(dropdown).toBeFocused();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("carousel links remain usable in grid and mobile carousel modes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await story(page, "tests-browser-composition-fixtures--responsive-carousel-links");

  const carousel = page.locator("ark-carousel");
  await expect(carousel).not.toHaveAttribute("active", "");
  await expect(page.getByRole("link", { name: "View Project Gamma" })).toBeVisible();
  await page.getByRole("link", { name: "View Project Alpha" }).click();
  await expect(page).toHaveURL(/#project-alpha$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(carousel).toHaveAttribute("active", "");
  await expect(carousel).toHaveAttribute("role", "group");
  await expect(carousel).toHaveAttribute("aria-label", "Featured case studies");
  await page.getByRole("button", { name: "Next case study" }).click();
  await expect(carousel).toHaveJSProperty("index", 1);
  await page.getByRole("link", { name: "View Project Beta" }).click();
  await expect(page).toHaveURL(/#project-beta$/);
});

test("toast updates in place when an existing id is reused", async ({ page }) => {
  await story(page, "tests-browser-composition-fixtures--toast-update-with-same-id");

  await page.getByRole("button", { name: "Start upload" }).click();
  const toast = page.locator("ark-toast#composition-toast-update");
  await expect(toast).toHaveCount(1);
  await expect(toast).toHaveAttribute("variant", "loading");
  await expect(toast).toMatchAriaSnapshot(`
    - status:
      - text: Uploading Uploading the report…
  `);
  await toast.evaluate((element) => element.setAttribute("data-test-identity", "loading"));

  await page.getByRole("button", { name: "Finish upload" }).click();
  await expect(toast).toHaveCount(1);
  await expect(toast).toHaveAttribute("variant", "success");
  await expect(toast).toHaveAttribute("data-test-identity", "loading");
  await expect(toast).toMatchAriaSnapshot(`
    - status:
      - text: Upload complete The report is ready.
  `);
});
