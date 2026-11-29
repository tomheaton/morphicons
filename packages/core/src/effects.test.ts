import { describe, expect, test } from "vitest";
import { EFFECTS, effectDuration, effectFrame } from "./effects.ts";

describe("effectFrame", () => {
  test("every effect starts and ends at rest", () => {
    for (const name of EFFECTS) {
      const end = effectDuration(name, 3) + 1;
      const last = effectFrame(name, end, 3, 24);
      const expected = name === "draw-off" ? 0 : 1;
      expect(
        last.map((frame) => [frame.opacity, frame.draw, frame.transform]),
      ).toEqual(Array(3).fill([1, expected, ""]));
    }
  });

  test("draw on starts hidden and reveals the path", () => {
    expect(effectFrame("draw-on", 0, 1, 24)[0]?.draw).toBe(0);
    expect(effectFrame("draw-on", 400, 1, 24)[0]?.draw).toBeGreaterThan(0.5);
  });

  test("by layer, later layers start later", () => {
    const [first, second] = effectFrame("pulse", 60, 2, 24, { byLayer: true });
    expect(first?.opacity).toBeLessThan(1);
    expect(second?.opacity).toBe(1);
  });

  test("speed shortens the effect", () => {
    expect(effectDuration("bounce", 1, { speed: 2 })).toBe(
      effectDuration("bounce", 1) / 2,
    );
  });

  test("bounce moves the icon mid-effect", () => {
    expect(effectFrame("bounce", 150, 1, 24)[0]?.transform).toMatch(
      /^translate\(0 -/,
    );
  });
});
