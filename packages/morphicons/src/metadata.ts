/** Groups for browsing icons. An icon can be in more than one. */
export const CATEGORIES = [
  "communication",
  "devices",
  "editing",
  "media",
  "nature",
  "objects",
  "people",
  "security",
  "status",
  "time",
  "weather",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface IconMetadata {
  categories: Category[];
  /** Other words people search for, including synonyms and spelling variants. */
  aliases: string[];
}

/** Categories and search words for every icon in `morphicons/icons`, keyed by export name. */
export const METADATA: Record<string, IconMetadata> = {
  sun: {
    categories: ["weather", "nature"],
    aliases: ["light", "day", "brightness", "sunny", "light mode", "theme"],
  },
  moon: {
    categories: ["weather", "nature"],
    aliases: ["dark", "night", "sleep", "crescent", "dark mode", "theme"],
  },
  cloud: {
    categories: ["weather", "nature", "devices"],
    aliases: ["cloudy", "overcast", "storage", "sync", "upload", "icloud"],
  },
  lightning: {
    categories: ["weather", "nature", "status"],
    aliases: ["bolt", "flash", "power", "energy", "electric", "fast", "storm"],
  },
  star: {
    categories: ["status", "objects"],
    aliases: [
      "favourite",
      "favorite",
      "rating",
      "rate",
      "important",
      "featured",
    ],
  },
  heart: {
    categories: ["status", "people"],
    aliases: ["love", "like", "favourite", "favorite", "health", "wishlist"],
  },
  bell: {
    categories: ["communication", "status"],
    aliases: ["notification", "alert", "alarm", "reminder", "ring"],
  },
  bookmark: {
    categories: ["objects", "editing"],
    aliases: ["save", "saved", "read later", "ribbon", "tag"],
  },
  house: {
    categories: ["objects"],
    aliases: ["home", "building", "start", "main", "dashboard"],
  },
  person: {
    categories: ["people"],
    aliases: ["user", "account", "profile", "avatar", "contact", "member"],
  },
  envelope: {
    categories: ["communication"],
    aliases: ["mail", "email", "e-mail", "inbox", "letter", "message"],
  },
  chat: {
    categories: ["communication"],
    aliases: [
      "message",
      "comment",
      "speech",
      "bubble",
      "conversation",
      "talk",
      "reply",
    ],
  },
  camera: {
    categories: ["devices", "media"],
    aliases: [
      "photo",
      "picture",
      "image",
      "capture",
      "snapshot",
      "photography",
    ],
  },
  calendar: {
    categories: ["time", "objects"],
    aliases: ["date", "schedule", "event", "day", "month", "appointment"],
  },
  folder: {
    categories: ["objects", "editing"],
    aliases: ["directory", "files", "documents", "archive", "collection"],
  },
  gear: {
    categories: ["objects", "editing"],
    aliases: [
      "settings",
      "preferences",
      "cog",
      "options",
      "config",
      "configure",
    ],
  },
  lock: {
    categories: ["security"],
    aliases: [
      "locked",
      "secure",
      "private",
      "password",
      "padlock",
      "protected",
    ],
  },
  flag: {
    categories: ["status", "objects"],
    aliases: ["report", "mark", "country", "milestone", "goal"],
  },
  trash: {
    categories: ["editing", "objects"],
    aliases: ["delete", "remove", "bin", "rubbish", "garbage", "discard"],
  },
  play: {
    categories: ["media"],
    aliases: ["start", "video", "music", "audio", "resume", "triangle"],
  },
};

/** Edit distance with adjacent swaps counted as one edit, so "stra" matches "star". */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const row = d[i] as number[];
      const above = d[i - 1] as number[];
      row[j] = Math.min(
        (above[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (above[j - 1] ?? 0) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(
          row[j] ?? 0,
          ((d[i - 2] as number[])[j - 2] ?? 0) + 1,
        );
      }
    }
  }
  return (d[a.length] as number[])[b.length] ?? 0;
}

/** Whether every character of `needle` appears in `haystack`, in order. */
function isSubsequence(needle: string, haystack: string): boolean {
  let index = 0;
  for (const char of haystack) {
    if (char === needle[index]) index++;
    if (index === needle.length) return true;
  }
  return false;
}

/** How well one query term matches one word or phrase, from 0 to 1. */
function matchTerm(term: string, candidate: string): number {
  if (candidate === term) return 1;
  if (candidate.startsWith(term)) return 0.9;
  if (candidate.split(/[\s-]/).some((word) => word.startsWith(term)))
    return 0.85;
  if (candidate.includes(term)) return 0.7;
  // Allow one typo in short words and two in longer ones, compared against a same-length prefix so partial words still match.
  const allowed = term.length >= 7 ? 2 : term.length >= 4 ? 1 : 0;
  if (allowed > 0) {
    const distance = Math.min(
      editDistance(term, candidate),
      editDistance(term, candidate.slice(0, term.length)),
    );
    if (distance <= allowed) return distance === 1 ? 0.6 : 0.45;
  }
  if (term.length >= 3 && isSubsequence(term, candidate)) return 0.3;
  return 0;
}

export interface IconSearchOptions {
  /** Only return icons in this category. */
  category?: Category;
  limit?: number;
}

export interface IconSearchResult {
  name: string;
  score: number;
  /** Whether a word only matched through a typo or scattered letters. */
  fuzzy: boolean;
}

/**
 * Searches icon names, aliases and categories with typo tolerance, so "seting" finds gear and "favourit" finds star and heart.
 * Every word of the query must match something.
 * Typo matches only appear when nothing matches cleanly, so "night" finds the moon and not "light".
 * An empty query returns every icon in the category, by name.
 */
export function searchIcons(
  query: string,
  { category, limit = Number.POSITIVE_INFINITY }: IconSearchOptions = {},
): IconSearchResult[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results: IconSearchResult[] = [];

  for (const [name, { categories, aliases }] of Object.entries(METADATA)) {
    if (category && !categories.includes(category)) continue;
    if (terms.length === 0) {
      results.push({ name, score: 0, fuzzy: false });
      continue;
    }

    let total = 0;
    let fuzzy = false;
    let matchedAll = true;
    for (const term of terms) {
      let best = 0;
      let bestQuality = 0;
      const candidates: [string, number][] = [
        [name, 3],
        ...aliases.map((alias): [string, number] => [alias, 2]),
        ...categories.map((item): [string, number] => [item, 1]),
      ];
      for (const [candidate, weight] of candidates) {
        const quality = matchTerm(term, candidate);
        if (quality * weight > best) {
          best = quality * weight;
          bestQuality = quality;
        }
      }
      if (best === 0) {
        matchedAll = false;
        break;
      }
      total += best;
      if (bestQuality < 0.7) fuzzy = true;
    }
    if (matchedAll) results.push({ name, score: total, fuzzy });
  }

  const clean = results.filter((result) => !result.fuzzy);
  return (clean.length > 0 ? clean : results)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit);
}
