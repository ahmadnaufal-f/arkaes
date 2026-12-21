import { afterEach, expect, it, vi } from "vitest";
import "../../register/ark-table-of-contents";

const mount = async (headings: string, minSections = 1) => {
  const article = document.createElement("article");
  article.id = "post";
  article.innerHTML = headings;

  const contents = document.createElement("ark-table-of-contents");
  contents.setAttribute("for", article.id);
  contents.setAttribute("min-sections", String(minSections));
  document.body.append(contents, article);
  await contents.updateComplete;
  return { contents, article };
};

afterEach(() => document.body.replaceChildren());

it("nests eligible headings and applies depth changes to the existing outline", async () => {
  const { contents } = await mount(`
    <h2 id="overview">Overview</h2>
    <h3 id="details">Details</h3>
    <h4 id="sample">Sample</h4>
    <h6 id="note">Note</h6>
    <h2 id="next">Next</h2>
  `);

  const nav = contents.renderRoot.querySelector("nav")!;
  const links = () => Array.from(nav.querySelectorAll("a"), (link) => link.hash);
  expect(links()).toEqual(["#overview", "#details", "#sample", "#next"]);
  expect(nav.querySelector('a[href="#sample"]')?.closest("ul")?.parentElement
    ?.querySelector(":scope > a")?.textContent?.trim()).toBe("Details");

  contents.maxDepth = 6;
  await contents.updateComplete;
  expect(links()).toEqual(["#overview", "#details", "#sample", "#note", "#next"]);

  contents.maxDepth = 2;
  await contents.updateComplete;
  expect(links()).toEqual(["#overview", "#next"]);
});

it("counts only ID-bearing H2 headings outside accordions towards eligibility", async () => {
  const { contents, article } = await mount(`
    <h2 id="first">First</h2>
    <h2 id="second">Second</h2>
    <h3 id="detail">Detail</h3>
    <ark-accordion>
      <h2 id="inside">Inside the accordion</h2>
    </ark-accordion>
    <h2>Without an anchor</h2>
  `, 3);
  expect(contents.hasAttribute("has-contents")).toBe(false);
  expect(contents.renderRoot.querySelector("nav")).toBeNull();

  article.insertAdjacentHTML("beforeend", '<h2 id="third">Third</h2>');
  await vi.waitFor(() => {
    expect(contents.hasAttribute("has-contents")).toBe(true);
    expect(contents.renderRoot.querySelectorAll("a")).toHaveLength(4);
    expect(contents.renderRoot.querySelector('a[href="#inside"]')).toBeNull();
  });
});

it("tracks shifted headings without rebuilding the outline for paragraph edits", async () => {
  const { contents, article } = await mount(
    '<h2 id="one">One</h2><p>Text</p><h2 id="two">Two</h2>',
  );
  const second = article.querySelector("#two")!;
  const paragraph = article.querySelector("p")!;
  const scan = vi.spyOn(article, "querySelectorAll");
  const active = () => contents.renderRoot.querySelector("a[aria-current]")?.getAttribute("href");

  second.getBoundingClientRect = () => new DOMRect(0, 200, 0, 0);
  paragraph.firstChild!.textContent = "Longer paragraph";
  await vi.waitFor(() => expect(active()).toBe("#one"));

  second.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
  paragraph.innerHTML = "<span>Short</span>";
  paragraph.id = "note";
  await vi.waitFor(() => expect(active()).toBe("#two"));
  expect(scan).not.toHaveBeenCalled();
});

it("refreshes the outline for heading edits, visibility changes and removed sections", async () => {
  const { contents, article } = await mount(
    '<h2 id="one">One</h2><section><h3 id="two"><em>Two</em></h3></section>',
  );
  const section = article.querySelector("section")!;
  const heading = section.querySelector("h3")!;
  const links = () => Array.from(contents.renderRoot.querySelectorAll("a"), (a) => a.hash);

  heading.querySelector("em")!.firstChild!.textContent = "Renamed";
  await vi.waitFor(() => expect(contents.renderRoot.querySelector('a[href="#two"]')?.textContent).toBe("Renamed"));
  heading.removeAttribute("id");
  await vi.waitFor(() => expect(links()).toEqual(["#one"]));
  heading.id = "new";
  await vi.waitFor(() => expect(links()).toEqual(["#one", "#new"]));
  section.hidden = true;
  await vi.waitFor(() => expect(links()).toEqual(["#one"]));
  section.hidden = false;
  await vi.waitFor(() => expect(links()).toEqual(["#one", "#new"]));
  section.remove();
  await vi.waitFor(() => expect(links()).toEqual(["#one"]));
});
