import { afterEach, describe, expect, it, vi } from "vitest";
import "../../register/ark-project-header";
import { ArkProjectHeader } from "../ark-project-header";

const root = document.documentElement;
const setAnchoring = (value: string, priority = "") => {
  if (value) root.style.setProperty("overflow-anchor", value, priority);
  else root.style.removeProperty("overflow-anchor");
};

afterEach(() => setAnchoring(""));

describe("ArkProjectHeader scroll anchoring", () => {
  it("restores the prior inline value and priority", () => {
    setAnchoring("auto", "important");
    const header = document.createElement("ark-project-header") as ArkProjectHeader;
    const internals = header as unknown as {
      _disableScrollAnchoring: () => void;
      _restoreScrollAnchoring: () => void;
    };

    internals._disableScrollAnchoring();
    expect(root.style.getPropertyValue("overflow-anchor")).toBe("none");
    internals._restoreScrollAnchoring();

    expect(root.style.getPropertyValue("overflow-anchor")).toBe("auto");
    expect(root.style.getPropertyPriority("overflow-anchor")).toBe("important");
  });

  it("preserves an inline change made by the page while mounted", () => {
    setAnchoring("auto");
    const header = document.createElement("ark-project-header") as ArkProjectHeader;
    const internals = header as unknown as {
      _disableScrollAnchoring: () => void;
      _restoreScrollAnchoring: () => void;
    };

    internals._disableScrollAnchoring();
    setAnchoring("auto", "important");
    internals._restoreScrollAnchoring();

    expect(root.style.getPropertyValue("overflow-anchor")).toBe("auto");
    expect(root.style.getPropertyPriority("overflow-anchor")).toBe("important");
  });

  it("lets a replacement header take ownership during overlapping teardown", () => {
    setAnchoring("auto", "important");
    const outgoing = document.createElement("ark-project-header") as ArkProjectHeader;
    const incoming = document.createElement("ark-project-header") as ArkProjectHeader;
    const internals = (header: ArkProjectHeader) => header as unknown as {
      _disableScrollAnchoring: () => void;
      _restoreScrollAnchoring: () => void;
    };

    internals(outgoing)._disableScrollAnchoring();
    internals(incoming)._disableScrollAnchoring();
    internals(outgoing)._restoreScrollAnchoring();
    expect(root.style.getPropertyValue("overflow-anchor")).toBe("none");

    internals(incoming)._restoreScrollAnchoring();
    expect(root.style.getPropertyValue("overflow-anchor")).toBe("auto");
    expect(root.style.getPropertyPriority("overflow-anchor")).toBe("important");
  });
});

describe("ArkProjectHeader scroll direction", () => {
  const setup = async () => {
    const header = document.createElement("ark-project-header");
    document.body.append(header);
    await header.updateComplete;
    const hero = header.shadowRoot!.querySelector<HTMLElement>(".hero")!;
    const sentinel = header.shadowRoot!.querySelector(".sentinel")!;
    const stack = hero.querySelector(".meta-collapse-inner")!;
    Object.defineProperty(stack, "scrollHeight", { value: 120 });
    const scroll = async (y: number) => {
      window.scrollTo(0, y);
      sentinel.getBoundingClientRect = () => new DOMRect(0, -y, 0, 0);
      window.dispatchEvent(new Event("scroll"));
      await new Promise(requestAnimationFrame);
    };
    return { header, hero, scroll };
  };

  it("requires 25px in a single touch gesture starting at the top", async () => {
    const { header, hero, scroll } = await setup();
    try {
      const touch = (type: string, clientY: number) => {
        const event = new Event(type, { cancelable: true });
        Object.defineProperty(event, "touches", { value: [{ clientY, clientX: 10 }] });
        window.dispatchEvent(event);
        return event.defaultPrevented;
      };

      await scroll(120);
      touch("touchstart", 100);
      await scroll(0);
      expect(touch("touchmove", 260)).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      touch("touchend", 260);
      touch("touchstart", 100);
      expect(touch("touchmove", 124)).toBe(true);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      expect(hero.style.getPropertyValue("--_pull-track")).toBe("0.2fr");
      touch("touchend", 124);
      expect(hero.classList.contains("is-pulling")).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      touch("touchstart", 200);
      touch("touchmove", 210);
      expect(hero.style.getPropertyValue("--_pull-distance")).toBe("10px");
      touch("touchmove", 224);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      touch("touchmove", 225);
      expect(hero.classList.contains("is-stuck")).toBe(false);
    } finally {
      header.remove();
      window.scrollTo(0, 0);
    }
  });

  it("ignores return momentum and expands at 25px within a fresh wheel gesture", async () => {
    const { header, hero, scroll } = await setup();
    try {
      const wheel = (timeStamp: number, deltaY: number) => {
        const event = new WheelEvent("wheel", { deltaY });
        Object.defineProperty(event, "timeStamp", { value: timeStamp });
        window.dispatchEvent(event);
      };
      expect(hero.classList.contains("is-stuck")).toBe(false);
      await scroll(59);
      expect(hero.classList.contains("is-hidden")).toBe(false);
      await scroll(60);
      expect(hero.classList.contains("is-hidden")).toBe(true);
      await scroll(300);
      await scroll(300);
      expect(hero.classList.contains("is-hidden")).toBe(true);
      await scroll(250);
      expect(hero.classList.contains("is-hidden")).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      await scroll(400);
      expect(hero.classList.contains("is-hidden")).toBe(true);
      wheel(100, -400);
      await scroll(0);
      wheel(120, -20);
      expect(hero.classList.contains("is-hidden")).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      expect(hero.classList.contains("is-pulling")).toBe(false);
      wheel(400, -24);
      expect(hero.classList.contains("is-stuck")).toBe(true);
      wheel(700, -15);
      expect(hero.style.getPropertyValue("--_pull-distance")).toBe("15px");
      wheel(720, -9);
      expect(hero.style.getPropertyValue("--_pull-distance")).toBe("24px");
      expect(hero.classList.contains("is-stuck")).toBe(true);
      wheel(740, -1);
      expect(hero.classList.contains("is-pulling")).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(false);
    } finally {
      header.remove();
      window.scrollTo(0, 0);
    }
  });
});

it("uses observed border boxes for the pinned offset across scrolls and resizes", async () => {
  type ReportSizes = (entries: Pick<ResizeObserverEntry, "target" | "borderBoxSize">[]) => void;
  let resize!: ReportSizes;
  class TestResizeObserver {
    constructor(callback: ReportSizes) { resize = callback; }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", TestResizeObserver);
  const header = document.createElement("ark-project-header");
  document.body.append(header);
  try {
    await header.updateComplete;
    const hero = header.shadowRoot!.querySelector(".hero")!;
    const sentinel = header.shadowRoot!.querySelector(".sentinel")!;
    const measure = vi.spyOn(hero, "getBoundingClientRect");
    const offset = () => root.style.getPropertyValue("--ark-project-header-pinned-bottom");
    const report = (target: Element, blockSize: number) => {
      resize([{ target, borderBoxSize: [{ blockSize, inlineSize: 600 }] }]);
    };
    const scroll = async (y: number) => {
      sentinel.getBoundingClientRect = () => new DOMRect(0, -y, 0, 12);
      window.dispatchEvent(new Event("scroll"));
      await new Promise(requestAnimationFrame);
    };
    report(sentinel, 12);
    report(hero, 240);
    expect(offset()).toBe("0px");
    await scroll(100);
    expect(offset()).toBe("252px");
    report(hero, 153.5);
    await scroll(300);
    expect(offset()).toBe("166px");
    report(sentinel, 20);
    expect(offset()).toBe("174px");
    await scroll(0);
    expect(offset()).toBe("174px");
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(offset()).toBe("0px");
    expect(measure).not.toHaveBeenCalled();
  } finally {
    header.remove();
    vi.unstubAllGlobals();
  }
});
