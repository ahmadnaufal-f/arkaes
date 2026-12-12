import { existsSync } from "node:fs";
import { join } from "node:path";
import { readFile, usageDir } from "./paths";

const cache = new Map<string, string | null>();

const familyByTag = new Map<string, string>([
  ...["root", "trigger", "portal", "overlay", "content", "title", "description", "close"]
    .map((part): [string, string] => [`ark-dialog-${part}`, "ark-dialog"]),
  ...["root", "brand", "links", "cta", "mobile-toggle", "mobile-menu"]
    .map((part): [string, string] => [`ark-navigation-${part}`, "ark-navigation"]),
  ["ark-nav-link", "ark-navigation"],
]);

/**
 * Load an exact usage snippet first, then fall back to the documented family.
 * The caller supplies a tag from the component manifest.
 */
export function loadUsage(tagName: string): string | null {
  const cached = cache.get(tagName);
  if (cached !== undefined) return cached;
  if (!/^ark-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tagName)) return null;

  const directory = usageDir();
  const exactPath = join(directory, `${tagName}.md`);
  const family = familyByTag.get(tagName);
  const path = existsSync(exactPath) || !family ? exactPath : join(directory, `${family}.md`);
  const content = existsSync(path) ? readFile(path).trim() : null;
  cache.set(tagName, content);
  return content;
}
