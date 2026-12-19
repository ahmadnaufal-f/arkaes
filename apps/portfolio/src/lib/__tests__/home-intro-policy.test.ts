import assert from "node:assert/strict";
import test from "node:test";

import {
  HOME_INTRO_TIMING,
  decideHomeIntroAt,
} from "../../animations/home-intro-policy.ts";

test("home intro timing defaults stay bounded", () => {
  assert.deepEqual(HOME_INTRO_TIMING, {
    gridDelayMs: 150,
    deadlineMs: 2500,
    maxGridFadeMs: 250,
  });
});

test("readiness starts before the deadline and otherwise keeps waiting", () => {
  for (const elapsedMs of [0, 80, 149, 150, 350, 900, 1500, 1650, 2499]) {
    assert.equal(decideHomeIntroAt(elapsedMs, true), "start", `${elapsedMs} ms ready`);
    assert.equal(decideHomeIntroAt(elapsedMs, false), "wait", `${elapsedMs} ms waiting`);
  }
});

test("the deadline wins for both timer callback orders", () => {
  const { deadlineMs } = HOME_INTRO_TIMING;
  const run = (first: "ready" | "deadline") => {
    let outcome: string = "wait";
    let terminal = false;
    for (const callback of [first, first === "ready" ? "deadline" : "ready"] as const) {
      if (terminal) continue;
      if (callback === "ready") {
        outcome = decideHomeIntroAt(deadlineMs, true);
      } else {
        outcome = decideHomeIntroAt(deadlineMs, false);
      }
      terminal = outcome !== "wait";
    }
    return outcome;
  };

  assert.equal(decideHomeIntroAt(deadlineMs, true), "timeout");
  assert.equal(decideHomeIntroAt(deadlineMs, false), "timeout");
  assert.equal(run("ready"), "timeout");
  assert.equal(run("deadline"), "timeout");
  assert.equal(decideHomeIntroAt(deadlineMs + 1, true), "timeout");
});
