import type { IconData } from "@morphicons/core";
import * as icons from "morphicons/icons";
import { METADATA, searchIcons } from "morphicons/metadata";

export interface CatalogEntry {
  name: string;
  /** The icon's categories, then its aliases. */
  tags: string[];
  icon: IconData;
}

/** Search words for each icon, from the shared metadata in `morphicons/metadata`. */
export const TAGS: Record<string, string[]> = Object.fromEntries(
  Object.entries(METADATA).map(([name, { categories, aliases }]) => [
    name,
    [...categories, ...aliases],
  ]),
);

export const catalog: CatalogEntry[] = Object.entries(icons).map(
  ([name, icon]) => ({ name, tags: TAGS[name] ?? [], icon }),
);

const byName = new Map(catalog.map((entry) => [entry.name, entry]));

/** Fuzzy-searches icons with the same ranking as the docs site's icon browser. */
export function searchCatalog(query: string, limit: number): CatalogEntry[] {
  return searchIcons(query, { limit }).flatMap(({ name }) => {
    const entry = byName.get(name);
    return entry ? [entry] : [];
  });
}
