import { describe, expect, test } from "vitest";
import { type IconData, resolveIcon } from "./icon";
import { toSVG } from "./svg";

const square: IconData = {
  grid: 16,
  outline: "M4 4H12V12H4Z",
  fill: "M2 2H14V14H2Z",
};

describe("resolveIcon", () => {
  test("returns the outline unchanged by default", () => {
    expect(resolveIcon(square)).toEqual({
      viewBox: "0 0 16 16",
      d: "M4 4H12V12H4Z",
      fillRule: "nonzero",
    });
  });

  test("uses the filled form when asked", () => {
    expect(resolveIcon(square, { fill: true }).d).toBe("M2 2H14V14H2Z");
  });

  test("falls back to the outline when there is no filled form", () => {
    expect(
      resolveIcon({ grid: 16, outline: "M0 0H1V1Z" }, { fill: true }).d,
    ).toBe("M0 0H1V1Z");
  });

  test("shrinks the icon into the middle of an enclosure", () => {
    const { d, fillRule } = resolveIcon(square, { enclosure: "circle" });
    expect(fillRule).toBe("evenodd");
    // An outlined circle is two subpaths, then the icon scaled by 0.5625 about the centre.
    expect(d).toMatch(/Z.*Z(M5\.75 5\.75H10\.25V10\.25H5\.75Z)$/);
  });

  test("draws one solid enclosure when filled, so the icon is cut out of it", () => {
    const { d } = resolveIcon(square, { enclosure: "square", fill: true });
    expect(d.match(/M/g)).toHaveLength(2);
  });
});

describe("toSVG", () => {
  test("hides unlabelled icons from assistive technology", () => {
    expect(toSVG(resolveIcon(square))).toContain(`aria-hidden="true"`);
  });

  test("labels icons and escapes attribute values", () => {
    const svg = toSVG(resolveIcon(square, { enclosure: "circle" }), {
      label: `Say "hi"`,
      size: 32,
      color: "red",
    });
    expect(svg).toContain(`role="img" aria-label="Say &quot;hi&quot;"`);
    expect(svg).toContain(`width="32"`);
    expect(svg).toContain(`fill-rule="evenodd"`);
  });
});
