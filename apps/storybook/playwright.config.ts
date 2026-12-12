import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:6106";

export default defineConfig({
  testDir: "./tests/browser",
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    browserName: "chromium",
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "vite preview --outDir storybook-static --host 127.0.0.1 --port 6106 --strictPort --bypass-lock",
    gracefulShutdown: { signal: "SIGTERM", timeout: 3000 },
    url: baseURL + "/index.json",
  },
});
