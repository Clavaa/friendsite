import type { StateSlug } from "../../site.config";
import keptJson from "./kept.json";

/**
 * Which county and town pages exist (scripts/build_kept.py → kept.json).
 * The team serves every county in both states; only the bigger counties
 * and towns have their own page. Smaller places are named on the county
 * and city pages, and their old URLs 301 (src/middleware.ts).
 */
interface StateKept {
  /** Kept county slug → kept town slugs. */
  counties: Record<string, string[]>;
  goneCounties: string[];
  /** Kept county slug → towns folded into the county page. */
  goneTowns: Record<string, string[]>;
}

export const kept = keptJson as Record<StateSlug, StateKept>;

const townSets: Record<string, Set<string>> = {};
for (const [state, k] of Object.entries(kept)) {
  for (const [county, towns] of Object.entries(k.counties)) {
    townSets[`${state}/${county}`] = new Set(towns);
  }
}

export function isKeptCounty(state: StateSlug, county: string): boolean {
  return county in kept[state].counties;
}

export function isKeptTown(state: StateSlug, county: string, town: string): boolean {
  return townSets[`${state}/${county}`]?.has(town) ?? false;
}

/** "county/town" path, as stored in local.json nearby lists. */
export function isKeptTownPath(state: StateSlug, path: string): boolean {
  const [county, town] = path.split("/");
  return isKeptTown(state, county, town);
}
