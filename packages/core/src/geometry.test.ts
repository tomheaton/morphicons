import { describe, expect, test } from "vitest";
import { arcToCubics, isClosed, pathLength, shapeToPath } from "./geometry.ts";

describe("pathLength", () => {
  test("measures lines exactly", () => {
    expect(pathLength("M0 0H3V4")).toBeCloseTo(7, 6);
  });

  test("measures a circle drawn with arcs", () => {
    expect(
      pathLength(shapeToPath("circle", { cx: "12", cy: "12", r: "4" })),
    ).toBeCloseTo(2 * Math.PI * 4, 2);
  });

  test("measures quadratic and smooth curves", () => {
    // A straight quadratic is just its chord.
    expect(pathLength("M0 0Q5 0 10 0T20 0")).toBeCloseTo(20, 4);
  });
});

describe("arcToCubics", () => {
  test("splits a half turn into quarter turns that land on the end point", () => {
    const cubics = arcToCubics(0, 0, 5, 5, 0, 0, 1, 10, 0);
    expect(cubics).toHaveLength(2);
    expect(cubics[1]?.slice(6)).toEqual([10, 0]);
  });

  test("scales radii that are too small to reach the end point", () => {
    expect(pathLength("M0 0A1 1 0 0 1 10 0")).toBeCloseTo(Math.PI * 5, 2);
  });
});

describe("isClosed", () => {
  test("treats a path that ends on its start as closed, with or without Z", () => {
    expect(isClosed("M0 0H4V4Z")).toBe(true);
    expect(isClosed("M0 0H4V4H0V0")).toBe(true);
    expect(isClosed("M0 0H4V4")).toBe(false);
  });
});

describe("shapeToPath", () => {
  test("rounds a rect's corners and caps them at half its size", () => {
    expect(
      shapeToPath("rect", {
        x: "2",
        y: "4",
        width: "20",
        height: "16",
        rx: "2",
      }),
    ).toBe(
      "M4 4H20A2 2 0 0 1 22 6V18A2 2 0 0 1 20 20H4A2 2 0 0 1 2 18V6A2 2 0 0 1 4 4Z",
    );
    expect(shapeToPath("rect", { width: "4", height: "4" })).toBe(
      "M0 0H4V4H0Z",
    );
  });

  test("converts lines and polygons", () => {
    expect(shapeToPath("line", { x1: "1", y1: "2", x2: "3", y2: "4" })).toBe(
      "M1 2L3 4",
    );
    expect(shapeToPath("polygon", { points: "0,0 4,0 4,4" })).toBe(
      "M0 0L4 0L4 4Z",
    );
  });

  test("rejects shapes it can't convert", () => {
    expect(() => shapeToPath("text", {})).toThrow("Unsupported shape <text>");
  });
});
