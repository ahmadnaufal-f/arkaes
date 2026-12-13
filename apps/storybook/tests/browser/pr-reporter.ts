import { appendFileSync } from "node:fs";
import type { Reporter, Suite } from "@playwright/test/reporter";

// Pass only test names and numeric comparison results to the comment job.
// The HTML report retains the full errors, screenshots and traces.
export default class PullRequestReporter implements Reporter {
  private suite?: Suite;

  onBegin(_config: unknown, suite: Suite) {
    this.suite = suite;
  }

  onEnd() {
    const output = process.env.GITHUB_OUTPUT;
    if (!output || !this.suite) return;

    const failures = this.suite.allTests()
      .filter((test) => test.outcome() === "unexpected")
      .map((test) => {
        const result = test.results.at(-1);
        const message = result?.errors.map((error) => error.message).join("\n") ?? "";
        const pixels = message.match(/(\d+) pixels? \(ratio [\d.]+ of all image pixels\)/);
        const screenshot = result?.attachments.some(({ name }) => name.endsWith("-actual.png"));
        return {
          title: test.title,
          pixels: pixels ? Number(pixels[1]) : undefined,
          screenshot: screenshot || message.includes("toHaveScreenshot"),
        };
      });
    appendFileSync(output, "failures=" + JSON.stringify(failures) + "\n");
  }
}
