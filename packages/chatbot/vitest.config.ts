import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Widget tests opt into happy-dom. Other tests run in Node.
    include: ["src/**/*.test.ts"],
  },
});
