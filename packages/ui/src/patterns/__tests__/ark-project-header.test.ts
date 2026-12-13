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
