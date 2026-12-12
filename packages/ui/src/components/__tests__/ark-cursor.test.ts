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
