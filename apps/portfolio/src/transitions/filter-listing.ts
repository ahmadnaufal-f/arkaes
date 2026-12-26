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

  const transition = document.startViewTransition({ update, types: ["listing"] });
  // Rapid selections or navigation can supersede the snapshot. The browser
  // still runs the update, so only the animation needs to be abandoned.
  transition.ready.catch((error: unknown) => {
    if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
  });
}
