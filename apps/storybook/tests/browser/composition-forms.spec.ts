import { expect, test } from "@playwright/test";
import { story } from "./stories";

const fixtureStory = "browser-forms-fixture--native-form-and-accordion";

test("custom element upgrades after dynamic registration in a fresh registry", async ({ page }) => {
  await story(page, fixtureStory);
  const moduleUrl = await page
    .locator("[data-browser-registration-module]")
    .getAttribute("data-browser-registration-module");
  expect(moduleUrl).toBeTruthy();

  await page.evaluate(async (registrationUrl) => {
    const frame = document.createElement("iframe");
    frame.id = "dynamic-registration-frame";
    const loaded = new Promise<void>((resolve) => {
      frame.addEventListener("load", () => resolve(), { once: true });
    });
    const moduleUrl = new URL(registrationUrl!, location.href).href;
    frame.srcdoc = `<!doctype html>
      <html><body>
        <ark-input label="Deferred field" name="deferred"></ark-input>
        <script type="module">
          const input = document.querySelector("ark-input");
          const beforeWasUnknown = customElements.get("ark-input") === undefined;
          const beforeWasUnupgraded = input.shadowRoot === null;
          try {
            await import(${JSON.stringify(moduleUrl)});
            await customElements.whenDefined("ark-input");
            await input.updateComplete;
            document.body.dataset.registrationState = JSON.stringify({
              beforeWasUnknown,
              beforeWasUnupgraded,
              registered: customElements.get("ark-input") === input.constructor,
              upgraded: input.shadowRoot !== null,
              label: input.shadowRoot.querySelector("label")?.textContent?.trim(),
            });
          } catch (error) {
            document.body.dataset.registrationError = String(error);
          }
        </script>
      </body></html>`;
    document.body.append(frame);
    await loaded;
  }, moduleUrl);

  const frameBody = page.frameLocator("#dynamic-registration-frame").locator("body");
  await expect(frameBody).toHaveAttribute("data-registration-state", /./);
  const state = await frameBody.getAttribute("data-registration-state");
  expect(JSON.parse(state!)).toEqual({
    beforeWasUnknown: true,
    beforeWasUnupgraded: true,
    registered: true,
    upgraded: true,
    label: "Deferred field",
  });
  await expect(frameBody).not.toHaveAttribute("data-registration-error", /./);
});

test("form-associated controls submit their values and restore defaults on native reset", async ({ page }) => {
  await story(page, fixtureStory);
  const form = page.locator("#native-form");
  const checkbox = page.getByRole("checkbox", { name: "Receive updates" });
  const toggle = page.getByRole("switch", { name: "Enable notifications" });
  const result = page.locator("#submission-result");

  await expect(checkbox).toBeChecked();
  await expect(toggle).not.toBeChecked();

  await form.evaluate((node) => {
    const nativeForm = node as HTMLFormElement;
    nativeForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = nativeForm.ownerDocument.querySelector("#submission-result");
      if (!result) throw new Error("Missing submission result output");
      result.textContent = JSON.stringify(Array.from(new FormData(nativeForm).entries()));
    });
  });

  await checkbox.click();
  await toggle.click();
  await page.getByRole("button", { name: "Submit form" }).click();
  await expect(result).toHaveText('[["notify","yes"]]');

  await page.getByRole("button", { name: "Reset form" }).click();
  await expect(checkbox).toBeChecked();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("button", { name: "Submit form" }).click();
  await expect(result).toHaveText('[["marketing","yes"]]');
});

test("accordion tabs skip a closed panel and enter its controls when opened", async ({ page }) => {
  await story(page, fixtureStory);
  const firstTrigger = page.getByRole("button", { name: "First section", exact: true });
  const secondTrigger = page.getByRole("button", { name: "Second section", exact: true });
  const firstAction = page.getByRole("button", { name: "First section action" });

  await firstTrigger.focus();
  await page.keyboard.press("Tab");
  await expect(secondTrigger).toBeFocused();

  await firstTrigger.focus();
  await page.keyboard.press("Enter");
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(firstAction).toBeFocused();
});
