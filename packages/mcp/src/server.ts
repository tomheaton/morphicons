import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  type Enclosure,
  resolveIcon,
  type Strokes,
  toSVG,
  WEIGHTS,
  type Weight,
} from "@morphicons/core";
import { z } from "zod";
import { catalog, searchCatalog } from "./catalog";
import { docs, searchDocs } from "./docs";

const text = (value: string) => ({
  content: [{ type: "text" as const, text: value }],
});

interface IconOptions {
  fill: boolean;
  enclosure?: Enclosure;
  weight: Weight;
  strokes: Strokes;
  strokeWidth?: number;
  absoluteStrokeWidth: boolean;
  size: number;
}

/** React code for the icon, with only the props that differ from the defaults. */
const usage = (name: string, options: IconOptions): string => {
  const props = [`icon={${name}}`];
  if (options.enclosure) props.push(`enclosure="${options.enclosure}"`);
  if (options.fill) props.push("fill");
  if (options.strokeWidth !== undefined) {
    props.push(`strokeWidth={${options.strokeWidth}}`);
  } else if (options.weight !== "regular") {
    props.push(`weight="${options.weight}"`);
  }
  if (options.strokes !== "rounded") props.push(`strokes="${options.strokes}"`);
  if (options.absoluteStrokeWidth) props.push("absoluteStrokeWidth");
  if (options.size !== 24) props.push(`size={${options.size}}`);
  return [
    `import { ${name} } from "morphicons/icons";`,
    `import { MorphIcon } from "morphicons/react";`,
    "",
    `<MorphIcon ${props.join(" ")} />`,
  ].join("\n");
};

/** Creates an MCP server with the morphicons tools. Each call returns a fresh server, so it can run stateless. */
export function createServer(): McpServer {
  const server = new McpServer({ name: "morphicons", version: "0.1.0" });

  server.registerTool(
    "search_icons",
    {
      title: "Search icons",
      description:
        "Search morphicons by name or meaning, such as 'settings' or 'dark mode'. Returns icon names and tags; pass a name to get_icon for its SVG and code.",
      inputSchema: {
        query: z.string().min(1).max(100),
        limit: z.number().int().min(1).max(50).default(10),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) => {
      const results = searchCatalog(query, limit).map(({ name, tags }) => ({
        name,
        tags,
      }));
      return text(
        results.length > 0
          ? JSON.stringify(results)
          : `No icons match "${query}". Every icon: ${catalog.map((entry) => entry.name).join(", ")}`,
      );
    },
  );

  server.registerTool(
    "get_icon",
    {
      title: "Get icon",
      description:
        "Get an icon's SVG markup and React usage code. Every icon has an outline and a filled form, nine weights from ultralight to black, rounded or square strokes, and can sit in a circle or square enclosure.",
      inputSchema: {
        name: z.string().max(50),
        fill: z.boolean().default(false),
        enclosure: z.enum(["circle", "square"]).optional(),
        weight: z
          .enum(Object.keys(WEIGHTS) as [Weight, ...Weight[]])
          .default("regular")
          .describe("Stroke weight. Ignored when strokeWidth is set."),
        strokes: z
          .enum(["rounded", "square"])
          .default("rounded")
          .describe("Rounded or square line ends and corners."),
        strokeWidth: z
          .number()
          .min(0.25)
          .max(6)
          .optional()
          .describe(
            "An exact stroke width in units of a 24 grid, overriding weight. Regular is 2.",
          ),
        absoluteStrokeWidth: z
          .boolean()
          .default(false)
          .describe(
            "Keep strokes the same width in pixels at any size, instead of scaling with the icon.",
          ),
        size: z
          .number()
          .int()
          .min(8)
          .max(512)
          .default(24)
          .describe("Width and height in pixels."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (options) => {
      const { name, fill, enclosure, weight, strokes, strokeWidth, size } =
        options;
      const entry = catalog.find((candidate) => candidate.name === name);
      if (!entry) {
        return {
          ...text(`No icon named "${name}". Use search_icons to find one.`),
          isError: true,
        };
      }
      const svg = toSVG(
        resolveIcon(entry.icon, {
          fill,
          enclosure,
          weight,
          strokes,
          strokeWidth,
        }),
        { size, absoluteStrokeWidth: options.absoluteStrokeWidth },
      );
      return text(`SVG:\n${svg}\n\nReact:\n${usage(name, options)}`);
    },
  );

  server.registerTool(
    "search_docs",
    {
      title: "Search docs",
      description:
        "Search the morphicons docs, such as 'install', 'React props' or 'enclosure'. Returns matching sections with their text and docs path.",
      inputSchema: {
        query: z.string().min(1).max(200),
        limit: z.number().int().min(1).max(10).default(3),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) => {
      const results = searchDocs(query, limit);
      if (results.length === 0) {
        const pages = [...new Set(docs.map((section) => section.page))];
        return text(`No docs match "${query}". Pages: ${pages.join(", ")}`);
      }
      return text(
        results
          .map(
            ({ page, heading, path, text: body }) =>
              `## ${page}: ${heading} (${path})\n\n${body}`,
          )
          .join("\n\n---\n\n"),
      );
    },
  );

  return server;
}
