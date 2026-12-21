import { afterEach, describe, expect, it } from "vitest";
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
  it("stays hidden at rest, returns on upward scroll and expands at the top", async () => {
    const header = document.createElement("ark-project-header");
    document.body.append(header);
    try {
      await header.updateComplete;
      const hero = header.shadowRoot!.querySelector(".hero")!;
      const sentinel = header.shadowRoot!.querySelector(".sentinel")!;
      const scroll = async (y: number) => {
        window.scrollTo(0, y);
        sentinel.getBoundingClientRect = () => new DOMRect(0, -y, 0, 0);
        window.dispatchEvent(new Event("scroll"));
        await new Promise(requestAnimationFrame);
      };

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
      await scroll(0);
      expect(hero.classList.contains("is-hidden")).toBe(false);
      expect(hero.classList.contains("is-stuck")).toBe(false);
    } finally {
      header.remove();
      window.scrollTo(0, 0);
    }
  });
});
