import { expect, type Locator, type Page } from "@playwright/test";
import { checkFonts } from "./fonts";

export async function capture(page: Page, name: string, region?: Locator) {
  await checkFonts(page);
  const filename = name + ".png";
  if (!region) {
    await expect(page).toHaveScreenshot(filename);
    return;
  }

  // Leave room for shadows and focus rings around isolated controls.
  const bounds = await region.boundingBox();
  if (!bounds) throw new Error("Missing screenshot region for " + name);
  const viewport = page.viewportSize()!;
  const x = Math.max(0, Math.floor(bounds.x) - 16);
  const y = Math.max(0, Math.floor(bounds.y) - 16);
  const width = Math.min(viewport.width, Math.ceil(bounds.x + bounds.width) + 16) - x;
  const height = Math.ceil(bounds.y + bounds.height) + 16 - y;
  await expect(page).toHaveScreenshot(filename, { clip: { x, y, width, height }, fullPage: true });
}
