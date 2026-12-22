# @arkaes/tokens

Readability-first design tokens for the Arkaes portfolio and UI system.

## CSS entry points

The package exports separate CSS layers so an app can choose whether it wants the
global page defaults:

| Import | Contents |
| --- | --- |
| `@arkaes/tokens/css` | Full stylesheet: tokens, light theme, global reset, and typography utilities. |
| `@arkaes/tokens/tokens.css` | `--ark-*` token defaults and CSS compatibility aliases only. No reset. |
| `@arkaes/tokens/theme.css` | Reduced-motion adjustments. The shipped theme is light only. |
| `@arkaes/tokens/reset.css` | Global box sizing and base page, form, link, and focus styles. |
| `@arkaes/tokens/typography.css` | `.ark-heading-*`, `.ark-text-*`, `.ark-label`, and `.ark-readable` utilities. Requires the token CSS. |
| `@arkaes/tokens/fonts.css` | Optional Google Fonts import for Plus Jakarta Sans, Newsreader, and Fira Code. |

The `@arkaes/tokens/styles/*.css` subpaths are aliases for the same individual
stylesheets. `@arkaes/tokens/css` does not load remote fonts; import `fonts.css`
if that is suitable for your app, or load/self-host the fonts separately.

`@arkaes/tokens/css` includes global selectors. It sets a light page color scheme,
base colors and typography on `html`/`body`, normalizes common margins and box
sizing, and defines focus and selection styles. Import it once at the app entry
point when those page defaults are wanted. For an app with its own reset, import
`@arkaes/tokens/tokens.css` instead.

```astro
---
import "@arkaes/tokens/css";
---
```

## TypeScript and JSON entry points

The generated entry exposes one flat map whose keys match DTCG dot paths:

```ts
import { tokens } from "@arkaes/tokens/generated";

tokens["color.accent"];
tokens["space.4"];
tokens["radius.md"];
tokens["font.sans"];
```

The package root also exports grouped views for convenient access. `colors` and
`space` preserve the previous names and now contain real values generated from
the flat map; their keys omit the corresponding `color.` or `space.` prefix.

```ts
import { colors, radius, space, typography } from "@arkaes/tokens";

colors.accent;
colors["warm-white"];
space["4"];
radius.md;
typography.fontFamily.sans;
typography.size["2xl"];
```

`@arkaes/tokens/tokens.json` is the machine-readable flat source. Each entry has
the dereferenced `value`, DTCG `type`, source `tier`, and `description`; `reference`
is included when the authored value contains a token alias. For example,
`color.surface` has a concrete value and retains its `{color.neutral-0}` reference.

## Token source and generated outputs

All DTCG values live in `tokens/` and are generated with
[Style Dictionary](https://styledictionary.com/). Primitive colors, spacing,
typography, and radius are in `tokens/primitive/`; semantic colors and legacy
component color aliases are in their respective directories. Do not hand-edit
generated CSS, TypeScript, or JSON outputs.

Generation runs on `pnpm install` and before `pnpm build`. Run it manually with:

```sh
pnpm --filter @arkaes/tokens generate
```

| Output | Path | Public entry |
| --- | --- | --- |
| CSS custom properties | `src/styles/tokens.generated.css` | Imported by `tokens.css` |
| Flat JSON with metadata | `src/generated/tokens.json` | `@arkaes/tokens/tokens.json` |
| Flat typed token map | `src/generated/tokens.ts` | `@arkaes/tokens/generated` |

CSS preserves authored aliases as `var()` chains. The JSON and TypeScript values
are dereferenced so programmatic consumers get concrete values; JSON's `tier`
and optional `reference` fields retain source and alias information.

The flat TypeScript map is the generated API. The root `colors`, `space`,
`radius`, and `typography` exports are grouped views over that map. CSS variables
with those canonical values are generated from the same DTCG sources, including
the `--ark-font-*`, `--ark-text-*`, `--ark-leading-*`, and `--ark-radius-*`
families.

Some CSS-only compatibility aliases remain in `tokens.css` for existing
stylesheets, including `--ark-font-size-*`, `--ark-line-height-*`,
`--ark-font-weight-*`, `--ark-letter-spacing-*`, and `--ark-ease-out`. They point
at canonical tokens but are not entries in the flat JSON or TypeScript map.
Legacy color names such as `--ark-color-warm-white` are DTCG component tokens,
so they remain present in the generated JSON, TypeScript, and CSS outputs.

The sans-serif stack matches the shipped CSS (`Plus Jakarta Sans`, followed by
system sans-serif fallbacks). Display serif remains for headings. Values and CSS
names are unchanged by moving typography and radius into the generation pipeline.

## Token-compliance check

CI runs `pnpm lint:tokens` (`scripts/token-lint.mjs`), which fails the build if
`@arkaes/ui` source hard-codes a raw hex color, or a px/rem value that matches a
`--ark-space-*` token used in a spacing property (`padding`/`margin`/`gap`/`inset`).
Layout dimensions and font sizes with no token equivalent are not flagged. The
spacing values it checks are read from the generated `tokens.json`, so adding a
step to the scale automatically extends what the linter enforces.

For a genuine one-off, add an escape-hatch comment on the offending line:

```ts
width: 3px; /* token-lint-disable-line: hairline divider, no 3px token */
```

Pre-existing occurrences are recorded in `scripts/token-lint-baseline.json` so the
check is green today but fails on any new raw value. After an intentional,
reviewed change to those values, refresh the baseline with
`node scripts/token-lint.mjs --update-baseline`.

## Recommended typography usage

```html
<h1 class="ark-heading-display">Architecture meets aesthetics.</h1>
<p class="ark-text-lead">
  Frontend engineering for polished, performance-minded interfaces.
</p>

<article class="ark-readable">
  <h2 class="ark-heading-section">Case study</h2>
  <p>
    Long-form content should use readable spacing, strong contrast, and a comfortable line length.
  </p>
</article>
```

## Typography rule

```txt
Display serif = brand expression
Sans-serif = reading clarity
```

Avoid using decorative serif typography for body text, labels, cards, and descriptions.
