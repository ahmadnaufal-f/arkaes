Use the ink-filled `primary` variant for the main action, the blush-filled
`secondary` for a supporting action, and `outline` for another available path.
Use `ghost` for low-emphasis actions, `link` for an underlined text action,
`command` for monospace utilities, and `pencil` for a hand-drawn outline that
traces on hover. The label goes
in the default slot. Renders a `<button>` unless `href` is set, in which case
it renders an `<a>`.

```html
<ark-button variant="primary">Get in touch</ark-button>
<ark-button variant="secondary">Browse all projects</ark-button>
<ark-button variant="outline">See the archive</ark-button>
<ark-button variant="ghost" size="sm">Cancel</ark-button>
<ark-button variant="link" href="/">Back to home page</ark-button>
<ark-button variant="command" aria-controls="notes" aria-expanded="false">Inspect layout</ark-button>
<ark-button variant="pencil" href="/#contact">Let's Talk</ark-button>

<!-- Directional glyphs go in the prefix/suffix slots -->
<ark-button variant="primary" href="/case-studies">
  View all case studies
  <span slot="suffix" aria-hidden="true">&rarr;</span>
</ark-button>

<!-- Destructive actions: tone composes with any variant -->
<ark-button variant="outline" tone="danger">Discard changes</ark-button>

<!-- Full-width submit inside a form -->
<ark-button variant="primary" type="submit" full-width>Submit</ark-button>

<!-- Loading -->
<ark-button variant="primary" loading>Saving…</ark-button>
```

Sizes `sm` / `md` / `lg` scale the box for the filled, outlined, ghost and
pencil variants. The link sizes scale its label. Use
`--ark-button-link-min-height` to set a minimum hit target for text links
and `--ark-button-font-size` to adjust the label size.

For a disclosure, set `aria-controls` to the ID of the panel and update
`aria-expanded` on the host when the panel changes.

For async work, assign a promise to the `loadingPromise` JS property and the
button shows a spinner until it settles:

```js
button.loadingPromise = fetch("/api/save", { method: "POST" });
```
