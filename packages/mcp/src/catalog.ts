import type { IconData } from "@morphicons/core";
import * as icons from "morphicons/icons";

export interface CatalogEntry {
  name: string;
  tags: string[];
  icon: IconData;
}

// Search terms for each icon, beyond its name.
// Every icon in morphicons/icons needs an entry here; a test checks this.
export const TAGS: Record<string, string[]> = {
  sun: ["light", "day", "brightness", "weather", "theme", "light mode"],
  moon: ["dark", "night", "sleep", "theme", "dark mode"],
  house: ["home", "building", "start", "main"],
  heart: ["love", "like", "favourite", "favorite", "health"],
  star: ["favourite", "favorite", "rating", "bookmark", "important"],
  bell: ["notification", "alert", "alarm", "reminder"],
  bookmark: ["save", "saved", "read later", "tag"],
  gear: ["settings", "preferences", "cog", "options", "config"],
  person: ["user", "account", "profile", "people", "avatar"],
  envelope: ["mail", "email", "message", "inbox", "letter"],
  chat: ["message", "comment", "speech", "conversation", "bubble"],
  camera: ["photo", "picture", "image", "capture"],
  cloud: ["weather", "storage", "sync", "upload"],
  lightning: ["flash", "power", "energy", "fast", "bolt", "electric"],
  trash: ["delete", "remove", "bin", "rubbish", "garbage"],
  folder: ["directory", "files", "documents"],
  calendar: ["date", "schedule", "event", "day"],
  lock: ["security", "private", "password", "locked"],
  flag: ["report", "mark", "country", "milestone"],
  play: ["start", "video", "media", "music", "resume"],
};

export const catalog: CatalogEntry[] = Object.entries(icons).map(
  ([name, icon]) => ({ name, tags: TAGS[name] ?? [], icon }),
);

const score = (entry: CatalogEntry, terms: string[]): number => {
  let total = 0;
  for (const term of terms) {
    if (entry.name === term) {
      total += 10;
    } else if (entry.name.includes(term)) {
      total += 5;
    } else if (entry.tags.includes(term)) {
      total += 3;
    } else if (entry.tags.some((tag) => tag.includes(term))) {
      total += 1;
    }
  }
  return total;
};

/** Ranks icons by how well their name and tags match the query. */
export function searchCatalog(query: string, limit: number): CatalogEntry[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return catalog
    .map((entry) => ({ entry, score: score(entry, terms) }))
    .filter((result) => result.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name),
    )
    .slice(0, limit)
    .map((result) => result.entry);
}
