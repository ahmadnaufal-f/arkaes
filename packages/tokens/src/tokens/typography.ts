import { tokens } from "../generated/tokens";

/** Stable grouped TypeScript view over the canonical DTCG typography tokens. */
export const typography = {
  fontFamily: {
    sans: tokens["font.sans"],
    display: tokens["font.display"],
    serif: tokens["font.serif"],
    mono: tokens["font.mono"],
  },
  size: {
    xs: tokens["text.xs"],
    sm: tokens["text.sm"],
    md: tokens["text.md"],
    lg: tokens["text.lg"],
    xl: tokens["text.xl"],
    "2xl": tokens["text.2xl"],
    "3xl": tokens["text.3xl"],
    "4xl": tokens["text.4xl"],
  },
  lineHeight: {
    none: tokens["leading.none"],
    tight: tokens["leading.tight"],
    snug: tokens["leading.snug"],
    normal: tokens["leading.normal"],
    relaxed: tokens["leading.relaxed"],
  },
  tracking: {
    tight: tokens["tracking.tight"],
    normal: tokens["tracking.normal"],
    wide: tokens["tracking.wide"],
    label: tokens["tracking.label"],
  },
  measure: {
    xs: tokens["measure.xs"],
    sm: tokens["measure.sm"],
    md: tokens["measure.md"],
    lg: tokens["measure.lg"],
  },
  weight: {
    thin: tokens["weight.thin"],
    regular: tokens["weight.regular"],
    medium: tokens["weight.medium"],
    semibold: tokens["weight.semibold"],
    bold: tokens["weight.bold"],
  },
} as const;

export type ArkaesTypographyScale = typeof typography;
