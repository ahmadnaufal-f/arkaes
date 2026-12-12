Place `ark-table-of-contents` next to the article it outlines. The `for`
attribute points to the article body's ID. Give each heading a unique ID
so the outline can link directly to it.

```html
<ark-table-of-contents for="post-body" max-depth="4" min-sections="3"></ark-table-of-contents>
<article id="post-body">
  <h2 id="intent">Name the intent</h2>
  <h3 id="semantic-tokens">Semantic tokens</h3>
  <h2 id="rollout">Roll out one surface</h2>
  <h2 id="review">Review the result</h2>
</article>
```

`max-depth` accepts heading levels 2 through 6 and defaults to 4.
`min-sections` counts eligible H2s and defaults to 1. Headings inside
`ark-accordion` or `ark-accordion-item` are omitted at every depth.
The outline is expanded on desktop and starts collapsed at 900px and below.

For a sticky sidebar, set `position: sticky` and its top inset on the
component in the page stylesheet. Set the article headings' `scroll-margin-top`
to match. The outline uses that margin when it decides which heading is active.
Use `--ark-toc-max-height` to keep long outlines within the available space.
In React, use `contentId`, `maxDepth`, and `minSections` props.
