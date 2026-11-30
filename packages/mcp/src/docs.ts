import index from "./docs.json" with { type: "json" };

export interface DocsSection {
  page: string;
  heading: string;
  path: string;
  text: string;
}

export const docs: DocsSection[] = index;

const count = (haystack: string, needle: string): number =>
  haystack.split(needle).length - 1;

const score = (section: DocsSection, terms: string[]): number => {
  const heading = section.heading.toLowerCase();
  const page = section.page.toLowerCase();
  const text = section.text.toLowerCase();
  let total = 0;
  for (const term of terms) {
    if (heading.includes(term)) total += 5;
    if (page.includes(term)) total += 2;
    total += Math.min(count(text, term), 5);
  }
  return total;
};

/** Ranks docs sections by how often the query's words appear, weighting headings most. */
export function searchDocs(query: string, limit: number): DocsSection[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 1);
  return docs
    .map((section) => ({ section, score: score(section, terms) }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((result) => result.section);
}
