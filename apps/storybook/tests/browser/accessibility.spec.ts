import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDialog, openDropdown, story } from "./stories";

async function scan(page: Page) {
  const id = new URL(page.url()).searchParams.get("id");
  const { violations } = await new AxeBuilder({ page })
    .include("#storybook-root, [data-ark-dialog-portal]")
    .analyze();
  const findings = violations.flatMap(({ id: rule, helpUrl, nodes }) =>
    nodes.map(({ target, html, failureSummary }) => ({
      story: id, rule, helpUrl, target, html, failureSummary,
    })),
  );
  await test.info().attach("axe", {
    body: JSON.stringify(findings, null, 2),
    contentType: "application/json",
  });
  expect(findings).toEqual([]);
}

test("primary button", async ({ page }) => {
  await story(page, "primitives-ark-button--primary");
  const button = page.getByRole("button");
  await expect(button).toBeVisible();
  await scan(page);
  await expect(button).toHaveAccessibleName("View all case studies");
});

test("invalid input describes the error", async ({ page }) => {
  await story(page, "primitives-ark-input--invalid");
  const input = page.getByRole("textbox", { name: "Email address" });
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  const error = page.getByRole("alert");
  await expect(error).toBeVisible();
  await expect(error).toHaveText("Enter a valid email address.");
  await expect(input).toHaveAttribute("aria-describedby", (await error.getAttribute("id"))!);
  await expect(input).toHaveAccessibleDescription("Enter a valid email address.");
  await scan(page);
});

test("dropdown commits a selection and cancels the next change", async ({ page }) => {
  const combo = await openDropdown(page);
  await scan(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(combo).toHaveAttribute("aria-expanded", "false");
  await expect(combo).toHaveText("Professional Work");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { selected: true })).toHaveText("Professional Work");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(combo).toHaveAttribute("aria-expanded", "false");
  await expect(combo).toHaveText("Professional Work");
  await expect(combo).toBeFocused();
});

test("portal dialog traps and restores focus", async ({ page }) => {
  const { trigger, dialog, close } = await openDialog(page);
  await scan(page);
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Confirm Action" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
