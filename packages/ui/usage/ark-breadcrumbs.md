Show a page's hierarchy using `ark-breadcrumbs`. Pass items in order from the
top-level page to the current page. Parent items with an `href` render as
links. The final item renders as plain text with `aria-current="page"`.

```html
<ark-breadcrumbs
  items='[
    {"label":"Home","href":"/"},
    {"label":"Projects","href":"/projects"},
    {"label":"Milk Pumping Tracker"}
  ]'
></ark-breadcrumbs>
```

In JavaScript or React, pass the array to the `items` property directly.
The trail wraps on narrow surfaces and keeps long labels readable. Set
`label` to localize the navigation landmark's accessible name.
