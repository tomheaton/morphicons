import { describe, expect, test } from "vitest";
import * as icons from "./icons";
import { CATEGORIES, METADATA, searchIcons } from "./metadata";

const names = (query: string, options?: Parameters<typeof searchIcons>[1]) =>
  searchIcons(query, options).map((result) => result.name);

describe("METADATA", () => {
  test("covers every icon, and nothing else", () => {
    expect(Object.keys(METADATA).sort()).toEqual(Object.keys(icons).sort());
  });

  test("puts every icon in at least one known category", () => {
    for (const { categories } of Object.values(METADATA)) {
      expect(categories.length).toBeGreaterThan(0);
      for (const category of categories) {
        expect(CATEGORIES).toContain(category);
      }
    }
  });
});

describe("searchIcons", () => {
  test("ranks an exact name first", () => {
    expect(names("star")[0]).toBe("star");
  });

  test("finds icons by alias", () => {
    expect(names("settings")[0]).toBe("gear");
    expect(names("delete")).toEqual(["trash"]);
  });

  test("tolerates typos and swapped letters", () => {
    expect(names("seting")[0]).toBe("gear");
    expect(names("stra")[0]).toBe("star");
    expect(names("favourit")).toEqual(
      expect.arrayContaining(["heart", "star"]),
    );
  });

  test("matches the start of a word as you type", () => {
    expect(names("env")[0]).toBe("envelope");
  });

  test("requires every word to match", () => {
    expect(names("dark mode")).toEqual(["moon"]);
  });

  test("filters by category, and lists the whole category for an empty query", () => {
    expect(names("", { category: "weather" })).toEqual([
      "cloud",
      "lightning",
      "moon",
      "sun",
    ]);
    expect(names("night", { category: "weather" })).toEqual(["moon"]);
  });

  test("returns nothing for nonsense", () => {
    expect(names("qqqq")).toEqual([]);
  });
});
