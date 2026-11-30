import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import * as icons from "morphicons/icons";
import { describe, expect, test } from "vitest";
import { TAGS } from "./catalog";
import { docs } from "./docs";
import { createServer } from "./server";

async function connect(): Promise<Client> {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await createServer().connect(serverTransport);
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(clientTransport);
  return client;
}

const textOf = (result: Awaited<ReturnType<Client["callTool"]>>): string =>
  (result.content as { text: string }[])[0]?.text ?? "";

describe("catalog", () => {
  test("has tags for every icon", () => {
    expect(Object.keys(TAGS).sort()).toEqual(Object.keys(icons).sort());
  });
});

describe("search_icons", () => {
  test("finds icons by tag, with the exact name first", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "search_icons",
      arguments: { query: "settings" },
    });
    expect(JSON.parse(textOf(result))[0].name).toBe("gear");
  });

  test("lists every icon when nothing matches", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "search_icons",
      arguments: { query: "zzz" },
    });
    expect(textOf(result)).toContain("Every icon: ");
  });
});

describe("get_icon", () => {
  test("returns SVG and usage code for a variant", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "get_icon",
      arguments: { name: "sun", fill: true, enclosure: "circle" },
    });
    expect(textOf(result)).toContain(`<mask id=`);
    expect(textOf(result)).toContain(
      `<MorphIcon icon={sun} enclosure="circle" fill />`,
    );
  });

  test("reports unknown icons as errors", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "get_icon",
      arguments: { name: "nope" },
    });
    expect(result.isError).toBe(true);
  });
});

describe("search_docs", () => {
  test("returns the matching section with its path", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "search_docs",
      arguments: { query: "install" },
    });
    expect(textOf(result)).toContain("(/docs#install)");
    expect(textOf(result)).toContain("pnpm add morphicons");
  });

  test("lists the pages when nothing matches", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "search_docs",
      arguments: { query: "zzz" },
    });
    expect(textOf(result)).toContain("Pages: ");
  });
});

describe("docs index", () => {
  test("matches the docs site's pages", async () => {
    const { buildDocsIndex } = await import("../scripts/generate-docs");
    expect(docs).toEqual(await buildDocsIndex());
  });
});

describe("get_icon stroke options", () => {
  test("applies square strokes and an exact stroke width", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "get_icon",
      arguments: { name: "heart", strokes: "square", strokeWidth: 1.5 },
    });
    const output = textOf(result);
    expect(output).toContain(`stroke-linecap="square"`);
    expect(output).toContain(`stroke-width="1.5"`);
    expect(output).toContain(
      `<MorphIcon icon={heart} strokeWidth={1.5} strokes="square" />`,
    );
  });

  test("keeps the stroke width in pixels when asked", async () => {
    const client = await connect();
    const scaled = textOf(
      await client.callTool({
        name: "get_icon",
        arguments: { name: "heart", size: 48 },
      }),
    );
    const fixed = textOf(
      await client.callTool({
        name: "get_icon",
        arguments: { name: "heart", size: 48, absoluteStrokeWidth: true },
      }),
    );
    expect(fixed).not.toEqual(scaled);
    expect(fixed).toContain("absoluteStrokeWidth size={48}");
  });
});
