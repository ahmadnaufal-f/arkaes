import { expect, test } from "@playwright/test";
import { capture } from "./capture";
import { story } from "./stories";

test("button emphasis scale", async ({ page }) => {
  await story(page, "primitives-ark-button--emphasis-scale");
  const root = page.locator("#storybook-root");
  await expect(root.locator("ark-button")).toHaveCount(7);
  await capture(page, "button-emphasis-scale", root);
});

test("button size matrix", async ({ page }) => {
  await story(page, "primitives-ark-button--size-matrix");
  const root = page.locator("#storybook-root");
  await expect(root.locator("ark-button")).toHaveCount(21);
  await capture(page, "button-size-matrix", root);
});

test("input states", async ({ page }) => {
  await story(page, "primitives-ark-input--states");
  const root = page.locator("#storybook-root");
  await expect(root.getByLabel("Default state")).toBeVisible();
  await expect(root.getByRole("alert")).toHaveText("This value is incorrect.");
  await expect(root.getByLabel("Disabled state")).toBeDisabled();
  await capture(page, "input-states", root);
});

test("password input reveal", async ({ page }) => {
  await story(page, "primitives-ark-input--password");
  const root = page.locator("#storybook-root");
  const password = root.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("type", "password");
  await password.fill("correct-horse-battery");
  await root.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(root.getByRole("button", { name: "Hide password" })).toBeVisible();
  await capture(page, "input-password-revealed", root);
});

test("checkbox states", async ({ page }) => {
  await story(page, "primitives-ark-checkbox--states");
  const root = page.locator("#storybook-root");
  const checkbox = (name: string) => root.getByRole("checkbox", { name, exact: true });
  await expect(checkbox("Unchecked")).not.toBeChecked();
  await expect(checkbox("Checked")).toBeChecked();
  await expect(checkbox("Indeterminate")).toHaveAttribute("aria-checked", "mixed");
  await expect(checkbox("Disabled (unchecked)")).toBeDisabled();
  await expect(checkbox("Disabled (checked)")).toBeDisabled();
  await capture(page, "checkbox-states", root);
});
