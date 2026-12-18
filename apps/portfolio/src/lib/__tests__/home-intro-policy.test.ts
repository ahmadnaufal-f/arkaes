import assert from "node:assert/strict";
import test from "node:test";

import {
  HOME_INTRO_TIMING,
  decideHomeIntroAt,
  homeIntroGridFadeMs,
} from "../../animations/home-intro-policy.ts";

test("home intro timing defaults stay bounded", () => {
  assert.deepEqual(HOME_INTRO_TIMING, {
    gridDelayMs: 150,
    deadlineMs: 1500,
    maxGridFadeMs: 250,
  });
});

test("readiness starts before the deadline and otherwise keeps waiting", () => {
  for (const elapsedMs of [0, 80, 149, 150, 350, 900, 1499]) {
    assert.equal(decideHomeIntroAt(elapsedMs, true), "start", `${elapsedMs} ms ready`);
    assert.equal(decideHomeIntroAt(elapsedMs, false), "wait", `${elapsedMs} ms waiting`);
  }
});

test("the 1500 ms deadline wins for both timer callback orders", () => {
  const run = (first: "ready" | "deadline") => {
    let outcome: string = "wait";
    let terminal = false;
    for (const callback of [first, first === "ready" ? "deadline" : "ready"] as const) {
      if (terminal) continue;
      if (callback === "ready") {
        outcome = decideHomeIntroAt(1500, true);
      } else {
        outcome = decideHomeIntroAt(1500, false);
      }
      terminal = outcome !== "wait";
    }
    return outcome;
  };

  assert.equal(decideHomeIntroAt(1500, true), "timeout");
  assert.equal(decideHomeIntroAt(1500, false), "timeout");
  assert.equal(run("ready"), "timeout");
  assert.equal(run("deadline"), "timeout");
  assert.equal(decideHomeIntroAt(1501, true), "timeout");
});

test("a visible grid can fade only within the remaining deadline budget", () => {
  assert.equal(homeIntroGridFadeMs(0), 250);
  assert.equal(homeIntroGridFadeMs(1250), 250);
  assert.equal(homeIntroGridFadeMs(1499), 1);
  assert.equal(homeIntroGridFadeMs(1500), 0);
  assert.equal(homeIntroGridFadeMs(1600), 0);
});
