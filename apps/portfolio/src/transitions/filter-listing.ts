// The same cards stay mounted across filters, so the browser can track them
// by element identity without borrowing the artwork's page transition names.
export function filterListing(update: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !CSS.supports("selector(:active-view-transition-type(listing))") ||
    !CSS.supports("view-transition-name: match-element") ||
    !CSS.supports("view-transition-class: result")
  ) {
    update();
    return;
  }

  document.startViewTransition({ update, types: ["listing"] });
}
