import { describe, expect, test } from "vitest";
import { parsePath, serializePath, transformPath } from "./path.ts";

describe("parsePath", () => {
  test("converts relative commands to absolute coordinates", () => {
    expect(parsePath("m1 2l3 4h5v6c1 1 2 2 3 3z")).toEqual([
      { type: "M", values: [1, 2] },
      { type: "L", values: [4, 6] },
      { type: "H", values: [9] },
      { type: "V", values: [12] },
      { type: "C", values: [10, 13, 11, 14, 12, 15] },
      { type: "Z", values: [] },
    ]);
  });

  test("reads compact numbers and arc parameters", () => {
    expect(parsePath("M8 0a.5.5 0 0 1 .5.5")).toEqual([
      { type: "M", values: [8, 0] },
      { type: "A", values: [0.5, 0.5, 0, 0, 1, 8.5, 0.5] },
    ]);
  });

  test("reads arc flags packed against the next number", () => {
    expect(parsePath("M0 0A1 1 0 0110 10")).toEqual([
      { type: "M", values: [0, 0] },
      { type: "A", values: [1, 1, 0, 0, 1, 10, 10] },
    ]);
  });

  test("treats coordinates after a moveto as linetos", () => {
    expect(parsePath("m1 1 2 2")).toEqual([
      { type: "M", values: [1, 1] },
      { type: "L", values: [3, 3] },
    ]);
  });

  test("returns to the subpath start after closepath", () => {
    expect(parsePath("M2 2L5 5Zm1 1")).toEqual([
      { type: "M", values: [2, 2] },
      { type: "L", values: [5, 5] },
      { type: "Z", values: [] },
      { type: "M", values: [3, 3] },
    ]);
  });

  test("rejects malformed data", () => {
    expect(() => parsePath("10 10")).toThrow(SyntaxError);
    expect(() => parsePath("M0 0Z 1 1")).toThrow(SyntaxError);
    expect(() => parsePath("M0 0A1 1 0 2 1 5 5")).toThrow(SyntaxError);
  });
});

describe("transformPath", () => {
  test("scales arc radii and translates end points", () => {
    const [, arc] = transformPath(parsePath("M0 0A2 2 0 0 1 4 4"), {
      scale: 0.5,
      x: 1,
      y: 2,
    });
    expect(arc).toEqual({ type: "A", values: [1, 1, 0, 0, 1, 3, 4] });
  });

  test("moves horizontal and vertical lines on their own axis", () => {
    expect(
      serializePath(
        transformPath(parsePath("M0 0H4V4"), { scale: 2, x: 1, y: 3 }),
      ),
    ).toBe("M1 3H9V11");
  });
});

describe("serializePath", () => {
  test("rounds to three decimal places", () => {
    expect(serializePath([{ type: "L", values: [1 / 3, 2.0004] }])).toBe(
      "L0.333 2",
    );
  });
});
