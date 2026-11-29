import { parsePath, serializePath, transformPath } from "./path";

/** The source data for one icon, drawn as filled shapes on a square grid. */
export interface IconData {
  /** Width and height of the square grid the paths are drawn on, such as 16 or 24. */
  grid: number;
  /** Path data for the outlined form. */
  outline: string;
  /** Path data for the filled form. Falls back to `outline` when missing. */
  fill?: string;
}

/** A shape drawn around the icon, like SF Symbols' `.circle` and `.square` variants. */
export type Enclosure = "circle" | "square";

export interface ResolveOptions {
  /** Use the filled form. With an enclosure, the enclosure is filled and the icon is cut out of it. */
  fill?: boolean;
  enclosure?: Enclosure;
}

/** A single path ready to render on any target: SVG markup, the DOM, React Native or a canvas. */
export interface ResolvedIcon {
  viewBox: string;
  d: string;
  fillRule: "nonzero" | "evenodd";
}

/** How much of the grid the icon takes up inside an enclosure. */
const ENCLOSED_SCALE = 0.5625;
/** Enclosure outline thickness, as a fraction of the grid. */
const ENCLOSURE_STROKE = 0.0625;
/** Corner radius of the square enclosure, as a fraction of the grid. */
const SQUARE_RADIUS = 0.1875;

const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;

const roundedSquare = (inset: number, size: number, r: number): string => {
  const min = inset;
  const max = inset + size;
  return `M${min + r} ${min}H${max - r}A${r} ${r} 0 0 1 ${max} ${min + r}V${max - r}A${r} ${r} 0 0 1 ${max - r} ${max}H${min + r}A${r} ${r} 0 0 1 ${min} ${max - r}V${min + r}A${r} ${r} 0 0 1 ${min + r} ${min}Z`;
};

const enclosurePath = (
  enclosure: Enclosure,
  grid: number,
  filled: boolean,
): string => {
  const stroke = grid * ENCLOSURE_STROKE;
  if (enclosure === "circle") {
    const c = grid / 2;
    return filled
      ? circle(c, c, c)
      : circle(c, c, c) + circle(c, c, c - stroke);
  }
  const r = grid * SQUARE_RADIUS;
  const outer = roundedSquare(0, grid, r);
  return filled
    ? outer
    : outer + roundedSquare(stroke, grid - stroke * 2, r - stroke);
};

/**
 * Resolves an icon and its variant options into one path.
 * Enclosures are combined with the even-odd fill rule, so the icon is cut out of a filled enclosure and sits inside an outlined one.
 * This assumes the icon's own subpaths don't overlap, which holds for icons drawn as clean outlines.
 */
export function resolveIcon(
  icon: IconData,
  { fill = false, enclosure }: ResolveOptions = {},
): ResolvedIcon {
  const { grid } = icon;
  const glyph = fill ? (icon.fill ?? icon.outline) : icon.outline;
  const viewBox = `0 0 ${grid} ${grid}`;

  if (!enclosure) {
    return { viewBox, d: glyph, fillRule: "nonzero" };
  }

  const offset = (grid * (1 - ENCLOSED_SCALE)) / 2;
  const scaledGlyph = serializePath(
    transformPath(parsePath(glyph), {
      scale: ENCLOSED_SCALE,
      x: offset,
      y: offset,
    }),
  );

  return {
    viewBox,
    d: enclosurePath(enclosure, grid, fill) + scaledGlyph,
    fillRule: "evenodd",
  };
}
