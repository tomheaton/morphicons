import { describe, expect, test } from "vitest";
import { type IconData, resolveIcon, withFixedStroke } from "./icon.ts";
import { toSVG } from "./svg.ts";

// A box with a door: the door is cut out when filled, like Lucide's house.
const box: IconData = {
  grid: 24,
  layers: [
    { d: "M4 4H20V20H4Z", fill: "fill", length: 64 },
    { d: "M10 20V14H14V20", role: "secondary", fill: "hole", length: 16 },
  ],
};

describe("resolveIcon", () => {
  test("strokes every layer at regular weight by default", () => {
    const { viewBox, layers, mask } = resolveIcon(box);
    expect(viewBox).toBe("0 0 24 24");
    expect(layers.map((layer) => [layer.paint, layer.strokeWidth])).toEqual([
      ["stroke", 2],
      ["stroke", 2],
    ]);
    expect(mask).toEqual([]);
  });

  test("sets the stroke width from the weight", () => {
    expect(resolveIcon(box, { weight: "black" }).layers[0]?.strokeWidth).toBe(
      3.25,
    );
    expect(
      resolveIcon(box, { weight: "ultralight" }).layers[0]?.strokeWidth,
    ).toBe(0.75);
  });

  test("takes an exact stroke width over the weight", () => {
    expect(
      resolveIcon(box, { weight: "black", strokeWidth: 1.25 }).layers[0]
        ?.strokeWidth,
    ).toBe(1.25);
  });

  test("pads the viewBox for a small scale and crops it for a large one", () => {
    expect(resolveIcon(box, { scale: "small" }).viewBox).toBe("-2 -2 28 28");
    expect(resolveIcon(box, { scale: "large" }).viewBox).toBe("1 1 22 22");
  });

  test("never crops an enclosure, which runs to the grid's edge", () => {
    expect(
      resolveIcon(box, { scale: "large", enclosure: "circle" }).viewBox,
    ).toBe("0 0 24 24");
  });

  test("fills closed layers and cuts holes through a mask when filled", () => {
    const { layers, mask } = resolveIcon(box, { fill: true });
    expect(layers).toHaveLength(1);
    expect(layers[0]?.paint).toBe("both");
    expect(mask).toEqual([
      { d: "M10 20V14H14V20", paint: "fill", strokeWidth: 2, keep: false },
    ]);
  });

  test("fades secondary layers in hierarchical mode and colours them in palette mode", () => {
    expect(
      resolveIcon(box, { mode: "hierarchical" }).layers.map(
        (layer) => layer.opacity,
      ),
    ).toEqual([1, 0.5]);
    expect(
      resolveIcon(box, { mode: "palette", colors: ["red", "blue"] }).layers.map(
        (layer) => layer.color,
      ),
    ).toEqual(["red", "blue"]);
  });

  test("draws an outlined enclosure around a smaller icon", () => {
    const { layers } = resolveIcon(box, { enclosure: "circle" });
    expect(layers).toHaveLength(3);
    expect(layers[0]?.role).toBe("secondary");
    // The box shrinks to 0.55 about the centre.
    expect(layers[1]?.d).toBe("M7.6 7.6H16.4V16.4H7.6Z");
  });

  test("cuts the filled icon out of a filled enclosure and keeps its holes", () => {
    const { layers, mask } = resolveIcon(box, {
      enclosure: "square",
      fill: true,
    });
    expect(layers).toHaveLength(1);
    expect(layers[0]?.paint).toBe("both");
    expect(mask.map((shape) => [shape.paint, shape.keep])).toEqual([
      ["both", false],
      ["fill", true],
    ]);
  });
});

describe("strokes", () => {
  test("rounds caps and joins by default and squares them when asked", () => {
    expect(resolveIcon(box)).toMatchObject({
      lineCap: "round",
      lineJoin: "round",
    });
    expect(resolveIcon(box, { strokes: "square" })).toMatchObject({
      lineCap: "square",
      lineJoin: "miter",
    });
  });

  test("keeps strokes the same width in pixels at any size", () => {
    const icon = withFixedStroke(resolveIcon(box, { fill: true }), 48);
    // Drawn at 48px, a 24-unit viewBox doubles everything, so the 2-unit stroke halves to stay 2px.
    expect(icon.layers[0]?.strokeWidth).toBe(1);
    expect(icon.mask[0]?.strokeWidth).toBe(1);
  });
});

describe("toSVG", () => {
  test("hides unlabelled icons from assistive technology", () => {
    expect(toSVG(resolveIcon(box))).toContain(`aria-hidden="true"`);
  });

  test("labels icons, escapes values and writes the mask", () => {
    const svg = toSVG(resolveIcon(box, { fill: true, color: `"red"` }), {
      label: `Say "hi"`,
      id: "door",
    });
    expect(svg).toContain(`role="img" aria-label="Say &quot;hi&quot;"`);
    expect(svg).toContain(`fill="&quot;red&quot;"`);
    expect(svg).toContain(`<mask id="door"`);
    expect(svg).toContain(`<g mask="url(#door)">`);
  });
});
