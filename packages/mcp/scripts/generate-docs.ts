// Generates src/docs.json, the search index for the search_docs tool, from the docs site's MDX pages.
// Run with `node scripts/generate-docs.ts` from packages/mcp; `pnpm build` runs it first.

import { readFile, writeFile } from "node:fs/promises";

export interface DocsSection {
  page: string;
  heading: string;
  path: string;
  text: string;
}

const DOCS_DIR = new URL("../../../apps/www/content/docs/", import.meta.url);
const OUTPUT = new URL("../src/docs.json", import.meta.url);

// Matches Fumadocs' heading anchors: lowercase, punctuation dropped, spaces as hyphens.
const slugify = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");

function parsePage(slug: string, source: string): DocsSection[] {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(source);
  const title =
    /^title:\s*(.+)$/m.exec(frontmatter?.[1] ?? "")?.[1]?.trim() ?? slug;
  const description =
    /^description:\s*(.+)$/m.exec(frontmatter?.[1] ?? "")?.[1]?.trim() ?? "";
  const body = source.slice(frontmatter?.[0].length ?? 0);
  const path = slug === "index" ? "/docs" : `/docs/${slug}`;

  // Drop MDX component lines such as `<Variants icon="heart" />`, which carry no text.
  const lines = body.split("\n").filter((line) => !/^\s*<\/?[A-Z]/.test(line));

  const sections: DocsSection[] = [];
  let heading = title;
  let anchor = "";
  let buffer: string[] = description ? [description] : [];
  let inCode = false;

  const flush = (): void => {
    const text = buffer.join("\n").trim();
    if (text) {
      sections.push({ page: title, heading, path: path + anchor, text });
    }
    buffer = [];
  };

  for (const line of lines) {
    if (line.startsWith("```")) {
      inCode = !inCode;
    }
    const match = inCode ? null : /^##\s+(.+)$/.exec(line);
    if (match?.[1]) {
      flush();
      heading = match[1].trim();
      anchor = `#${slugify(heading)}`;
    } else {
      buffer.push(line);
    }
  }
  flush();
  return sections;
}

// Page slugs in the order the sidebar shows them, following folders through their own meta.json.
async function listPages(folder = ""): Promise<string[]> {
  const meta = JSON.parse(
    await readFile(new URL(`${folder}meta.json`, DOCS_DIR), "utf8"),
  ) as { pages: string[] };
  const slugs = await Promise.all(
    meta.pages.map(async (name) => {
      try {
        return await listPages(`${folder}${name}/`);
      } catch {
        return [`${folder}${name}`];
      }
    }),
  );
  return slugs.flat();
}

export async function buildDocsIndex(): Promise<DocsSection[]> {
  const pages = await Promise.all(
    (await listPages()).map(async (slug) =>
      parsePage(slug, await readFile(new URL(`${slug}.mdx`, DOCS_DIR), "utf8")),
    ),
  );
  return pages.flat();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const index = await buildDocsIndex();
  await writeFile(OUTPUT, `${JSON.stringify(index, null, 2)}\n`);
  console.log(`Wrote ${index.length} docs sections`);
}
