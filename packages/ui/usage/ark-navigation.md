The site navigation bar is composed from subpart elements under
`ark-navigation-root`. Provide both the desktop links and a mirrored mobile menu.

```html
<ark-navigation-root>
  <ark-navigation-brand href="/"></ark-navigation-brand>

  <ark-navigation-links>
    <ark-nav-link href="/#work">Work</ark-nav-link>
    <ark-nav-link href="/#about">About</ark-nav-link>
    <ark-nav-link href="/writing">Writing</ark-nav-link>
  </ark-navigation-links>

  <ark-navigation-cta href="/#contact">Let's talk</ark-navigation-cta>

  <ark-navigation-mobile-toggle></ark-navigation-mobile-toggle>
  <ark-navigation-mobile-menu>
    <ark-nav-link href="/#work">Work</ark-nav-link>
    <ark-nav-link href="/#about">About</ark-nav-link>
    <ark-nav-link href="/writing">Writing</ark-nav-link>
  </ark-navigation-mobile-menu>
</ark-navigation-root>
```

Add the `scrolled` attribute to `ark-navigation-root` for the condensed
scrolled-past state. The root listens for `ark-nav:menu-toggle` from the mobile
toggle automatically.

## Immersive mode

The root also drives an immersive state, at every viewport width: once the page
has scrolled past the resting height of the bar, the bar itself dissolves and
its children become separate floating pills — brand, links and CTA on a desktop;
at 900px and below, the brand and hamburger appear as pills. In both scrolled
states, the page content fades into the header background toward the top edge,
under a dark gradient that reaches 28% opacity at the top.
Set `--ark-nav-immersive-scrim` to any CSS background or `none` to disable it. While the
page is moving the pills tuck away — the scrim stays put, since it is the
backdrop the content travels under — and they settle back in shortly after
scrolling stops. On pages with an `ark-project-header`, the pills also return
as soon as the header slides fully into view. Further upward scrolling keeps
them visible until the user scrolls down again.

In immersive mode the mobile drawer opens over the scrim and behind the
brand and toggle pills. Both keep their positions, backgrounds and borders.
The menu links scroll below the pills. Keyboard focus inside the header holds the pills open, so a scroll
triggered by tabbing never hides the control the focus ring is on.

While the pills are tucked away the root publishes `--ark-nav-chrome-away: 1` on
`:root` (`0` the rest of the time), so other fixed chrome can travel with them
instead of holding room for pills that have stepped aside.

The pills sit on `--ark-shadow-md` rather than the `--ark-shadow-float` the
bottom dock uses: they share the top of the screen with `ark-project-header`,
itself elevated while pinned, and two float-height shadows stacked there is more
depth than that corner can carry. The CTA takes the pill radius through
to its anchor. On the solid header, the pencil outline traces on hover when
motion is enabled. The immersive CTA uses a solid pill border.

The root sets `immersive` and `immersive-hidden` on itself — set them by hand
only to pin a state (a story, a screenshot). Tune the look with:

| Custom property                       | Default                    |
| ------------------------------------- | -------------------------- |
| `--ark-nav-immersive-margin-block`    | `12px`                     |
| `--ark-nav-immersive-pill-size`       | `44px`                     |
| `--ark-nav-immersive-pill-bg`         | translucent nav background |
| `--ark-nav-immersive-pill-radius`     | `var(--ark-radius-full)`   |
| `--ark-nav-immersive-links-gap`       | `var(--ark-space-6)`       |
| `--ark-nav-immersive-scrim`           | Top-down gradient          |
| `--ark-nav-immersive-hidden-shift`    | `-8px`                     |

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

Set the brand’s `label` when the home link’s accessible name needs a different
spelling or language. The brand can display an optional decorative background image through
`--ark-nav-brand-decoration` and `--ark-nav-brand-decoration-content: ""`.
Desktop and mobile menu links use the system sans font with zero letter
spacing. The desktop CTA uses the same type. At 900px and below, the CTA
is hidden in both menu states.

Use `--ark-nav-link-font` and `--ark-nav-link-tracking` to set link type, and
`--ark-nav-cta-font`, `--ark-nav-cta-tracking`, and
`--ark-nav-cta-resting-padding` for the CTA. The CTA and mobile toggle
support minimum hit targets through `--ark-nav-cta-min-height` and
`--ark-nav-toggle-min-size`.

Use `ark-navigation-cta::part(link)` to style the CTA anchor, including its
hover and focus presentation.
