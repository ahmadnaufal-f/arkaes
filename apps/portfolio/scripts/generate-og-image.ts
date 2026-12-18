/**
 * Regenerates public/og-default.png — the fallback social share card used by
 * every page that has no image of its own (see src/lib/seo.ts).
 *
 * Run with `pnpm --filter @arkaes/portfolio og:image`. The output PNG is
 * committed, so this only needs re-running when the brand or the copy changes.
 *
 * Fetches and inlines the portfolio webfonts, reads the existing sketchbook
 * artwork locally, and drives a Chromium binary over the DevTools protocol.
 *
 * CDP rather than Chromium's simpler `--screenshot` flag: that flag sizes the
 * image to the *outer* window while painting only the *inner* viewport, which
 * is ~87px shorter, so the bottom of the card comes out blank. Setting the
 * metrics explicitly via Emulation.setDeviceMetricsOverride renders exactly
 * WIDTH x HEIGHT with no chrome to subtract.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { colors } from "@arkaes/tokens";
import {
  AUTHOR_JOB_TITLE,
  AUTHOR_NAME,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_HEIGHT as HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH as WIDTH,
} from "../src/lib/seo";

const OUTPUT = fileURLToPath(
  new URL(`../public${DEFAULT_OG_IMAGE}`, import.meta.url),
);
const sketchbook = (fileName: string) =>
  new URL(`../public/sketchbook/${fileName}`, import.meta.url).href;

const GOOGLE_FONTS_CSS =
  "https://fonts.googleapis.com/css2" +
  "?family=Caveat:wght@500" +
  "&family=Cormorant+Garamond:ital,wght@0,600;1,600" +
  "&family=Plus+Jakarta+Sans:wght@400;500";

// Google Fonts serves a different @font-face set per User-Agent; a modern
// browser UA is what gets us woff2 rather than ttf.
const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) " +
  "Chrome/120.0.0.0 Safari/537.36";

const CHROMIUM_CANDIDATES = [
  process.env.CHROMIUM_BIN,
  "/opt/pw-browsers/chromium/chrome-linux/chrome",
  "/opt/pw-browsers/chromium",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter((candidate): candidate is string => Boolean(candidate));

const findChromium = (): string => {
  for (const candidate of CHROMIUM_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    "No Chromium binary found. Set CHROMIUM_BIN to a Chrome/Chromium executable.",
  );
};

/**
 * Google Fonts splits each family into per-subset @font-face blocks, each
 * preceded by a `/* subset *\/` comment. We only render Latin text, so pull
 * just those blocks and inline their woff2 — embedding every subset would
 * multiply the payload for glyphs that never render.
 */
const inlineLatinFontFaces = async (css: string): Promise<string> => {
  const blocks = css.split(/\/\*\s*([\w-]+)\s*\*\//).slice(1);
  const latin: string[] = [];

  for (let i = 0; i < blocks.length; i += 2) {
    const subset = blocks[i];
    const block = blocks[i + 1];
    if (subset !== "latin" || !block?.includes("@font-face")) continue;

    const url = block.match(/url\((https:\/\/[^)]+\.woff2)\)/)?.[1];
    if (!url) continue;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download ${url}: ${response.status}`);
    }
    const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
    latin.push(
      block.replace(
        /url\(https:\/\/[^)]+\.woff2\)/,
        `url(data:font/woff2;base64,${base64})`,
      ),
    );
  }

  if (latin.length === 0) throw new Error("No latin @font-face blocks found.");
  return latin.join("\n");
};

const buildHtml = (fontFaces: string): string => {
  const [givenName, ...familyName] = AUTHOR_NAME.split(" ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      ${fontFaces}

      * { box-sizing: border-box; margin: 0; }

      body {
        background: ${colors.bg} url("${sketchbook("paper-grain.png")}") repeat;
        background-size: 384px;
        color: ${colors.text};
        display: grid;
        font-family: "Plus Jakarta Sans", sans-serif;
        grid-template-rows: 64px 1fr 48px;
        height: ${HEIGHT}px;
        padding: 38px 68px 33px;
        width: ${WIDTH}px;
      }

      header, footer {
        align-items: center;
        display: flex;
      }

      header {
        border-bottom: 1px solid ${colors["neutral-200"]};
        font: 600 33px/1 "Cormorant Garamond", Georgia, serif;
        gap: 11px;
        letter-spacing: .035em;
      }

      header em { color: ${colors.accent}; }

      main {
        align-items: center;
        display: grid;
        gap: 22px;
        grid-template-columns: 420px minmax(0, 1fr);
      }

      .name {
        font: 600 126px/.79 "Cormorant Garamond", Georgia, serif;
        letter-spacing: -.047em;
      }

      .name em {
        color: ${colors.accent};
        display: table;
        line-height: .92;
        margin-left: .37em;
        position: relative;
      }

      .name img {
        bottom: -.1em;
        height: .17em;
        left: 0;
        position: absolute;
        width: 108%;
      }

      .role {
        font-size: 31px;
        font-weight: 500;
        margin-top: 32px;
      }

      .specialty {
        color: ${colors["text-muted"]};
        font-size: 23px;
        margin-top: 7px;
      }

      figure {
        justify-self: end;
        max-width: 588px;
        width: 100%;
      }

      .drawing {
        display: block;
        filter: saturate(.615) hue-rotate(-8deg);
        height: auto;
        mix-blend-mode: multiply;
        width: 100%;
      }

      figcaption {
        align-items: center;
        color: ${colors.accent};
        display: flex;
        font: 500 30px/1 "Caveat", cursive;
        gap: 20px;
        margin-left: 22px;
      }

      footer {
        border-top: 1px solid ${colors["neutral-200"]};
        color: ${colors["text-muted"]};
        font-size: 22px;
        font-weight: 500;
        padding-top: 8px;
      }
    </style>
  </head>
  <body>
    <header>
      <img src="${sketchbook("arch-mark.svg")}" width="29" height="33" alt="" />
      <span>ARK<em>Æ</em>S</span>
    </header>
    <main>
      <div>
        <h1 class="name">${givenName} <em>${familyName.join(" ")}<img src="${sketchbook("name-strokes.svg")}" alt="" /></em></h1>
        <p class="role">${AUTHOR_JOB_TITLE}</p>
        <p class="specialty">UI architecture and design systems</p>
      </div>
      <figure>
        <img class="drawing" src="${sketchbook("jakarta-arch.webp")}" width="1536" height="1024" alt="A terracotta arch and stairs frame the Jakarta skyline beside a tree." />
        <figcaption>
          A view of Jakarta
          <img src="${sketchbook("swatches.svg")}" width="110" height="28" alt="" />
        </figcaption>
      </figure>
    </main>
    <footer>arkaes.dev</footer>
  </body>
</html>
`;
};

/** Minimal DevTools-protocol client over the browser's WebSocket endpoint. */
class CdpSession {
  #socket: WebSocket;
  #nextId = 1;
  #pending = new Map<
    number,
    { resolve: (value: Record<string, unknown>) => void; reject: (error: Error) => void }
  >();
  #events = new Set<string>();

  private constructor(socket: WebSocket) {
    this.#socket = socket;
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as {
        id?: number;
        method?: string;
        error?: { message: string };
        result?: Record<string, unknown>;
      };
      if (message.method) this.#events.add(message.method);
      if (message.id === undefined) return;
      const pending = this.#pending.get(message.id);
      if (!pending) return;
      this.#pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result ?? {});
    });
  }

  static async connect(url: string): Promise<CdpSession> {
    const socket = new WebSocket(url);
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener("open", () => resolve(), { once: true });
      socket.addEventListener(
        "error",
        () => reject(new Error(`Failed to open CDP socket at ${url}`)),
        { once: true },
      );
    });
    return new CdpSession(socket);
  }

  send(method: string, params: Record<string, unknown> = {}) {
    const id = this.#nextId++;
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#socket.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Poll for a one-shot lifecycle event (e.g. Page.loadEventFired). */
  async waitForEvent(method: string, timeoutMs = 15_000) {
    const deadline = Date.now() + timeoutMs;
    while (!this.#events.has(method)) {
      if (Date.now() > deadline) {
        throw new Error(`Timed out waiting for ${method}`);
      }
      await delay(25);
    }
  }

  close() {
    this.#socket.close();
  }
}

/** Chromium writes its actual port here once the debugging server is up. */
const readDevToolsPort = async (userDataDir: string): Promise<number> => {
  const portFile = path.join(userDataDir, "DevToolsActivePort");
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const [port] = (await readFile(portFile, "utf8")).split("\n");
      if (port) return Number(port);
    } catch {
      // Not written yet — Chromium is still starting.
    }
    await delay(50);
  }
  throw new Error("Chromium did not expose a DevTools port.");
};

const screenshot = async (htmlPath: string): Promise<Buffer> => {
  const userDataDir = path.join(tmpdir(), `arkaes-og-profile-${process.pid}`);
  const browser = spawn(
    findChromium(),
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    const port = await readDevToolsPort(userDataDir);
    const targets = (await (
      await fetch(`http://127.0.0.1:${port}/json/list`)
    ).json()) as { type: string; webSocketDebuggerUrl?: string }[];
    const page = targets.find(
      (target) => target.type === "page" && target.webSocketDebuggerUrl,
    );
    if (!page?.webSocketDebuggerUrl) throw new Error("No page target found.");

    const cdp = await CdpSession.connect(page.webSocketDebuggerUrl);
    try {
      await cdp.send("Page.enable");
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: WIDTH,
        height: HEIGHT,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await cdp.send("Page.navigate", { url: pathToFileURL(htmlPath).href });
      await cdp.waitForEvent("Page.loadEventFired");
      const ready = await cdp.send("Runtime.evaluate", {
        expression: "Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode())])",
        awaitPromise: true,
      });
      if (ready.exceptionDetails) {
        throw new Error("Could not decode the artwork for the social share card.");
      }
      const { data } = (await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
      })) as { data: string };
      return Buffer.from(data, "base64");
    } finally {
      cdp.close();
    }
  } finally {
    // Wait for the process to actually exit before removing its profile —
    // Chromium keeps flushing state on the way down and rmdir would race it.
    const exited = new Promise<void>((resolve) =>
      browser.once("exit", () => resolve()),
    );
    browser.kill();
    await Promise.race([exited, delay(5_000)]);
    // A leftover temp profile is harmless; a failed cleanup throwing away a
    // successful render is not.
    await rm(userDataDir, { force: true, recursive: true }).catch(() => {});
  }
};

const main = async () => {
  const response = await fetch(GOOGLE_FONTS_CSS, {
    headers: { "user-agent": BROWSER_UA },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch Google Fonts CSS: ${response.status}`);
  }

  const html = buildHtml(await inlineLatinFontFaces(await response.text()));

  const workDir = path.join(tmpdir(), `arkaes-og-${process.pid}`);
  await mkdir(workDir, { recursive: true });
  const htmlPath = path.join(workDir, "og.html");

  try {
    await writeFile(htmlPath, html, "utf8");
    await writeFile(OUTPUT, await screenshot(htmlPath));
    console.log(`Wrote ${OUTPUT} (${WIDTH}x${HEIGHT})`);
  } finally {
    await rm(workDir, { force: true, recursive: true });
  }
};

await main();
