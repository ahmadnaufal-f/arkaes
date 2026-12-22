import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

// Replace only the preview's Google Fonts stylesheet. Keep the token family names
// and variable axes, including optical sizing for Newsreader.
const faces = [
  ["Fira Code", "300 700", "normal", "wght"],
  ["Newsreader", "200 800", "normal", "standard"],
  ["Newsreader", "200 800", "italic", "standard"],
  ["Plus Jakarta Sans", "300 800", "normal", "wght"],
  ["Plus Jakarta Sans", "300 800", "italic", "wght"],
] as const;

const css = faces.map(([family, weight, style, axes]) => {
  const slug = family.toLowerCase().replaceAll(" ", "-");
  const file = `${slug}-latin-${axes}-${style}.woff2`;
  const path = `node_modules/@fontsource-variable/${slug}/files/${file}`;
  const data = readFileSync(path).toString("base64");
  return `@font-face {
    font-family: "${family}";
    font-style: ${style};
    font-weight: ${weight};
    src: url(data:font/woff2;base64,${data}) format("woff2");
  }`;
}).join("\n");

export async function serveFonts(page: Page) {
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: css }),
  );
}

export async function checkFonts(page: Page) {
  for (const [family, , style] of faces) {
    const font = `${style} 400 16px "${family}"`;
    const loaded = await page.evaluate(async (font) => {
      const matches = await document.fonts.load(font);
      return matches.some((face) => face.status === "loaded");
    }, font);
    expect(loaded, font).toBe(true);
  }
  await page.evaluate(async () => { await document.fonts.ready; });
}
