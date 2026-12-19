Docks a centred row of floating actions to the bottom edge of the viewport. It
is the bottom-edge counterpart to `ark-navigation`'s immersive header and
follows the same scroll rule: the actions step out of the way while the page is
moving and settle back in once it stops.

```html
<ark-floating-action-container>
  <ark-scroll-top></ark-scroll-top>
  <ark-chatbot docked launcher-label="Chat"></ark-chatbot>
</ark-floating-action-container>
```

The container centres whatever is slotted into it and has no opinion about what
the actions are. Hiding is suspended while a slotted action carries the `open`
attribute — an expanded `ark-chatbot` panel, say — or while the keyboard focus
ring is inside the dock.

Once the page has scrolled, content fades into the page background toward the
bottom edge, under a dark gradient that reaches 28% opacity at the bottom.
Set `--ark-floating-action-scrim`
to any CSS background or `none` to disable it.

An action that collapses itself as the page state changes should subtract half of
`--ark-floating-action-gap` from each of its inline margins while collapsed, so
the gap the row still draws around it nets out and the remaining actions stay
exactly centred. `ark-scroll-top` does this; anything else can copy it.

| Custom property                        | Default                     |
| -------------------------------------- | --------------------------- |
| `--ark-floating-action-gap`             | `var(--ark-space-3)`        |
| `--ark-floating-action-margin-block`    | `var(--ark-space-4)`        |
| `--ark-floating-action-scrim`           | Bottom-up gradient          |
| `--ark-floating-action-hidden-shift`    | `8px`                       |

Set these properties on `:root` to style both the header and bottom actions.
Each component points its gradient toward the center of the viewport.

| Shared property | Default |
| --- | --- |
| `--ark-edge-fade-size` | `44px` |
| `--ark-edge-fade-strength` | `28%` |
| `--ark-edge-fade-color` | `var(--ark-color-blush-900)` |
| `--ark-edge-fade-bg` | `var(--ark-color-bg)` |

The component-specific background overrides the shared gradient. The scrim
is also exposed as the `scrim` CSS part.
