import { expect, it, vi } from "vitest";
import "../../register/ark-cursor";

it("moves the same cursor after reconnecting", async () => {
  const media = window.matchMedia("(hover: hover) and (pointer: fine)");
  vi.spyOn(media, "matches", "get").mockReturnValue(true);
  const matchMedia = vi.spyOn(window, "matchMedia").mockReturnValue(media);
  const cursor = document.createElement("ark-cursor");
  try {
    document.body.append(cursor);
    await cursor.updateComplete;
    cursor.remove();
    document.body.append(cursor);
    await cursor.updateComplete;

    document.dispatchEvent(new PointerEvent("pointermove", { clientX: 75, clientY: 44 }));
    const mover = cursor.shadowRoot!.querySelector<HTMLElement>(".mover")!;
    expect(mover.style.transform).toBe("translate3d(75px, 44px, 0)");
  } finally {
    cursor.remove();
    matchMedia.mockRestore();
  }
});

it("hides on viewport exit and blur, then follows the next pointer movement", async () => {
  const media = window.matchMedia("(hover: hover) and (pointer: fine)");
  vi.spyOn(media, "matches", "get").mockReturnValue(true);
  vi.spyOn(window, "matchMedia").mockReturnValue(media);
  const cursor = document.createElement("ark-cursor");
  const link = document.createElement("a");
  link.href = "/projects";
  try {
    document.body.append(cursor, link);
    await cursor.updateComplete;
    const mover = cursor.shadowRoot!.querySelector(".mover")!;
    expect(mover.hasAttribute("data-visible")).toBe(false);

    link.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }));
    await cursor.updateComplete;
    expect(cursor.label).toBe("Navigate");
    expect(mover.hasAttribute("data-visible")).toBe(true);

    document.documentElement.dispatchEvent(new PointerEvent("pointerleave"));
    await cursor.updateComplete;
    expect(mover.hasAttribute("data-visible")).toBe(false);
    expect(cursor.label).toBe("");
    expect(document.documentElement.hasAttribute("data-custom-cursor")).toBe(false);

    document.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse" }));
    await cursor.updateComplete;
    expect(mover.hasAttribute("data-visible")).toBe(true);
    window.dispatchEvent(new Event("blur"));
    await cursor.updateComplete;
    expect(mover.hasAttribute("data-visible")).toBe(false);
  } finally {
    cursor.remove();
    link.remove();
    vi.restoreAllMocks();
  }
});
