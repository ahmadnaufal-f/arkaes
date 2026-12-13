import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

/**
 * Walk up from this module until the directory holding the generated
 * `custom-elements.json` is found. That directory is the package root both in
 * this monorepo (after `pnpm build`) and in the published npm package, where
 * the manifest and `usage/` folder ship alongside `dist/`.
 */
export function findPackageRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(join(dir, "custom-elements.json"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(
    "arkaes-mcp: could not locate custom-elements.json. Run `pnpm build` in @arkaes/ui first.",
  );
}

export function manifestPath(root = findPackageRoot()): string {
  return join(root, "custom-elements.json");
}

/** Read the MCP server version from the package actually being executed. */
export function packageVersion(root = findPackageRoot()): string {
  const packageJson = JSON.parse(readFile(join(root, "package.json"))) as { version?: unknown };
  if (typeof packageJson.version !== "string" || packageJson.version.length === 0) {
    throw new Error(`arkaes-mcp: package.json at ${root} does not declare a version.`);
  }
  return packageJson.version;
}

export function usageDir(root = findPackageRoot()): string {
  return join(root, "usage");
}

/**
 * Resolve the token CSS. `@arkaes/tokens` exports the CSS file directly, so we
 * resolve it through Node rather than guessing a path — this works against
 * both workspace source and the published dist. DTCG tokens are read from the
 * generated JSON; this stylesheet supplies CSS-only aliases and other
 * hand-authored values.
 */
export function tokensCssPath(): string {
  return require.resolve("@arkaes/tokens/tokens.css");
}

/**
 * Resolve the DTCG flat token JSON (`{ "color.accent": { value, type, tier,
 * reference?, description? }, … }`) generated from the token sources.
 * `value` is dereferenced; `reference` preserves the authored alias when there
 * is one. Returns null if the installed `@arkaes/tokens` predates the DTCG
 * migration.
 */
export function tokensJsonPath(): string | null {
  try {
    return require.resolve("@arkaes/tokens/tokens.json");
  } catch {
    return null;
  }
}

export function readFile(path: string): string {
  return readFileSync(path, "utf8");
}
