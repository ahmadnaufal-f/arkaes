import { describe, expect, it } from "vitest";
import { ArkButton, defineArkButton } from "../primitives/ark-button";
import { ArkMediaCard, defineArkMediaCard } from "../patterns/ark-media-card";

defineArkButton();
defineArkMediaCard();

describe("loadingPromise rejection handling", () => {
  it.each([
    ["ark-button", () => document.createElement("ark-button") as ArkButton],
    ["ark-media-card", () => document.createElement("ark-media-card") as ArkMediaCard],
  ])("clears pending state for a rejected %s promise", async (_name, create) => {
    const el = create();
    document.body.append(el);
    const rejected = Promise.reject(new Error("request failed"));
    // The consumer still observes the original rejection.
    const consumed = rejected.catch(() => undefined);

    el.loadingPromise = rejected;
    await consumed;
    await Promise.resolve();
    await el.updateComplete;

    expect(el.loadingPromise).toBe(rejected);
    expect(el.hasAttribute("loading")).toBe(false);
    el.remove();
  });
});
