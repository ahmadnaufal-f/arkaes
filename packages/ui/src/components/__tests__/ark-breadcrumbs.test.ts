import { afterEach, expect, it } from "vitest";
import "../../register/ark-breadcrumbs";

afterEach(() => {
  document.body.replaceChildren();
});

it("renders native parent links and a plain current page from an HTML attribute", async () => {
  const breadcrumb = document.createElement("ark-breadcrumbs");
  breadcrumb.setAttribute("items", JSON.stringify([
    { label: "Home", href: "/" },
    { label: "Projects", href: "/projects" },
    { label: "Milk Pumping Tracker", href: "/projects/milk-tracker" },
  ]));
  document.body.append(breadcrumb);
  await breadcrumb.updateComplete;

  const nav = breadcrumb.renderRoot.querySelector('nav[aria-label="Breadcrumb"]');
  expect([...nav!.querySelectorAll("a")].map((link) => link.getAttribute("href")))
    .toEqual(["/", "/projects"]);
  const current = nav!.querySelector('[aria-current="page"]');
  expect(current?.tagName).toBe("SPAN");
  expect(current?.textContent).toBe("Milk Pumping Tracker");
  expect(nav!.querySelectorAll('.separator[aria-hidden="true"]')).toHaveLength(2);
});

it("updates the current page when the items change", async () => {
  const breadcrumb = document.createElement("ark-breadcrumbs");
  breadcrumb.items = [{ label: "Home" }];
  document.body.append(breadcrumb);
  await breadcrumb.updateComplete;

  breadcrumb.items = [{ label: "Home", href: "/" }, { label: "Projects" }];
  await breadcrumb.updateComplete;

  expect(breadcrumb.renderRoot.querySelector('[aria-current="page"]')?.textContent)
    .toBe("Projects");
  expect(breadcrumb.renderRoot.querySelector("a")?.textContent).toBe("Home");
});
