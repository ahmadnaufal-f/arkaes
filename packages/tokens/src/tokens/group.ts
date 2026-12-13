import { tokens } from "../generated/tokens";

/** Build a typed grouped view over the generated flat `tokens` export. */
type TokenGroup<Prefix extends string> = {
  readonly [Name in keyof typeof tokens as Name extends `${Prefix}.${string}`
    ? Name extends `${Prefix}.${infer Key}`
      ? Key
      : never
    : never]: (typeof tokens)[Name];
};

export function groupTokens<const Prefix extends string>(prefix: Prefix): TokenGroup<Prefix> {
  const dottedPrefix = `${prefix}.`;
  return Object.fromEntries(
    Object.entries(tokens)
      .filter(([name]) => name.startsWith(dottedPrefix))
      .map(([name, value]) => [name.slice(dottedPrefix.length), value]),
  ) as TokenGroup<Prefix>;
}
