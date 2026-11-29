import { parsePath, serializePath, transformPath } from "./path.ts";

/** A layer's place in the hierarchy, used by the hierarchical and palette rendering modes. */
export type Role = "primary" | "secondary" | "tertiary";

/**
 * How a layer draws in the filled form.
 * `fill`: filled and stroked. `stroke`: stroked only.
 * `hole`: cut out of the filled shapes as a filled area. `hole-stroke`: cut out as a stroke.
 */
export type FillPaint = "fill" | "stroke" | "hole" | "hole-stroke";

/** One drawn part of an icon, as a stroked path on the icon's grid. */
export interface IconLayer {
  d: string;
  role?: Role;
  /** How the layer draws in the filled form. Defaults to `stroke`. */
  fill?: FillPaint;
  /** The path's length in grid units, for draw effects. */
  length: number;
}

/** The source data for one icon: stroked layers on a square grid. */
export interface IconData {
  /** Width and height of the square grid the layers are drawn on, such as 24. */
  grid: number;
  layers: IconLayer[];
}

/** A shape drawn around the icon, like SF Symbols' `.circle` and `.square` variants. */
export type Enclosure = "circle" | "square";

/** The nine weights, matching SF Symbols and the San Francisco font. */
export type Weight =
  | "ultralight"
  | "thin"
  | "light"
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "heavy"
  | "black";

/** The icon's size relative to the text beside it. */
export type Scale = "small" | "medium" | "large";

/**
 * `monochrome`: one colour. `hierarchical`: one colour at falling opacity by role.
 * `palette`: a colour per role.
 */
export type RenderingMode = "monochrome" | "hierarchical" | "palette";

/** `rounded`: round caps and joins, as Lucide draws them. `square`: square caps and mitred joins. */
export type Strokes = "rounded" | "square";

export interface ResolveOptions {
  /** Use the filled form. With an enclosure, the enclosure is filled and the icon is cut out of it. */
  fill?: boolean;
  enclosure?: Enclosure;
  /** Defaults to `regular`. */
  weight?: Weight;
  /** Defaults to `medium`. */
  scale?: Scale;
  /** Defaults to `monochrome`. */
  mode?: RenderingMode;
  /** Defaults to `rounded`. */
  strokes?: Strokes;
  /** An exact stroke width in units of a 24 grid, overriding `weight`. Regular is 2. */
  strokeWidth?: number;
  /** Defaults to `currentColor`. */
  color?: string;
  /** For `palette`: the primary, secondary and tertiary colours. Missing ones fall back to `color`. */
  colors?: string[];
}

/** What a layer paints. */
export type Paint = "fill" | "stroke" | "both";

/** A layer ready to draw on any target. */
export interface RenderLayer {
  d: string;
  paint: Paint;
  color: string;
  opacity: number;
  strokeWidth: number;
  role: Role;
  length: number;
}

/**
 * A shape in the mask over the visible layers.
 * The mask starts fully visible; each shape hides (`keep: false`) or shows again (`keep: true`) what is under it, in order.
 */
export interface MaskLayer {
  d: string;
  paint: Paint;
  strokeWidth: number;
  keep: boolean;
}

/** An icon resolved for one set of options. Renderers draw `layers` in order, under `mask` when there is one. */
export interface ResolvedIcon {
  viewBox: string;
  lineCap: "round" | "square";
  lineJoin: "round" | "miter";
  layers: RenderLayer[];
  mask: MaskLayer[];
}

/** Stroke widths on a 24-unit grid. Regular matches Lucide's 2. */
export const WEIGHTS: Record<Weight, number> = {
  ultralight: 0.75,
  thin: 1,
  light: 1.5,
  regular: 2,
  medium: 2.25,
  semibold: 2.5,
  bold: 2.75,
  heavy: 3,
  black: 3.25,
};

/** Padding added round the grid, in grid units on a 24 grid; negative crops into the icon's own margin. */
const SCALE_PADDING: Record<Scale, number> = { small: 2, medium: 0, large: -1 };

const HIERARCHY: Record<Role, number> = {
  primary: 1,
  secondary: 0.5,
  tertiary: 0.3,
};

/** How much of the grid the icon takes up inside an enclosure. */
const ENCLOSED_SCALE = 0.55;
/** The icon's strokes inside an enclosure, relative to the enclosure's. */
const ENCLOSED_STROKE = 0.8;

const ROLE_INDEX: Record<Role, number> = {
  primary: 0,
  secondary: 1,
  tertiary: 2,
};

function enclosurePath(
  enclosure: Enclosure,
  grid: number,
  strokeWidth: number,
): string {
  const inset = strokeWidth / 2;
  if (enclosure === "circle") {
    const c = grid / 2;
    const r = c - inset;
    return `M${c - r} ${c}A${r} ${r} 0 1 0 ${c + r} ${c}A${r} ${r} 0 1 0 ${c - r} ${c}Z`;
  }
  const min = inset;
  const max = grid - inset;
  const r = grid * 0.22;
  return `M${min + r} ${min}H${max - r}A${r} ${r} 0 0 1 ${max} ${min + r}V${max - r}A${r} ${r} 0 0 1 ${max - r} ${max}H${min + r}A${r} ${r} 0 0 1 ${min} ${max - r}V${min + r}A${r} ${r} 0 0 1 ${min + r} ${min}Z`;
}

/** Resolves an icon and its options into layers and a mask. */
export function resolveIcon(
  icon: IconData,
  {
    fill = false,
    enclosure,
    weight = "regular",
    scale = "medium",
    mode = "monochrome",
    strokes = "rounded",
    strokeWidth: customStroke,
    color = "currentColor",
    colors = [],
  }: ResolveOptions = {},
): ResolvedIcon {
  const { grid } = icon;
  const unit = grid / 24;
  const strokeWidth = (customStroke ?? WEIGHTS[weight]) * unit;
  // An enclosure runs to the grid's edge, so a large scale can't crop into it.
  const padding =
    (enclosure ? Math.max(0, SCALE_PADDING[scale]) : SCALE_PADDING[scale]) *
    unit;
  const viewBox = `${-padding} ${-padding} ${grid + padding * 2} ${grid + padding * 2}`;
  const lineCap = strokes === "square" ? "square" : "round";
  const lineJoin = strokes === "square" ? "miter" : "round";

  const paintFor = (role: Role): { color: string; opacity: number } => {
    if (mode === "hierarchical") {
      return { color, opacity: HIERARCHY[role] };
    }
    if (mode === "palette") {
      // An empty slot falls back to `color`, so a layer is never left black by an unset colour.
      return { color: colors[ROLE_INDEX[role]] || color, opacity: 1 };
    }
    return { color, opacity: 1 };
  };

  // Inside an enclosure the icon shrinks about the centre and its strokes thin a little.
  const k = enclosure ? ENCLOSED_SCALE : 1;
  const offset = (grid * (1 - k)) / 2;
  const glyphStroke = enclosure ? strokeWidth * ENCLOSED_STROKE : strokeWidth;
  const place = (d: string): string =>
    k === 1
      ? d
      : serializePath(
          transformPath(parsePath(d), { scale: k, x: offset, y: offset }),
        );

  const glyph = icon.layers.map((layer) => ({
    d: place(layer.d),
    role: layer.role ?? "primary",
    length: layer.length * k,
    filled: layer.fill ?? "stroke",
    strokeWidth: glyphStroke,
  }));

  const layers: RenderLayer[] = [];
  const mask: MaskLayer[] = [];

  if (enclosure && fill) {
    // A filled enclosure with the filled icon cut out of it; the icon's own holes show the enclosure again.
    const d = enclosurePath(enclosure, grid, strokeWidth);
    layers.push({
      d,
      paint: "both",
      ...paintFor("primary"),
      strokeWidth,
      role: "primary",
      length: 0,
    });
    for (const layer of glyph) {
      if (layer.filled === "fill" || layer.filled === "stroke") {
        mask.push({
          d: layer.d,
          paint: layer.filled === "fill" ? "both" : "stroke",
          strokeWidth: layer.strokeWidth,
          keep: false,
        });
      }
    }
    for (const layer of glyph) {
      if (layer.filled === "hole" || layer.filled === "hole-stroke") {
        mask.push({
          d: layer.d,
          paint: layer.filled === "hole" ? "fill" : "stroke",
          strokeWidth: layer.strokeWidth,
          keep: true,
        });
      }
    }
    return { viewBox, lineCap, lineJoin, layers, mask };
  }

  if (enclosure) {
    const d = enclosurePath(enclosure, grid, strokeWidth);
    layers.push({
      d,
      paint: "stroke",
      ...paintFor("secondary"),
      strokeWidth,
      role: "secondary",
      length: Math.PI * grid,
    });
  }

  for (const layer of glyph) {
    const base = {
      d: layer.d,
      ...paintFor(layer.role),
      strokeWidth: layer.strokeWidth,
      role: layer.role,
      length: layer.length,
    };
    if (!fill) {
      layers.push({ ...base, paint: "stroke" });
    } else if (layer.filled === "fill") {
      layers.push({ ...base, paint: "both" });
    } else if (layer.filled === "stroke") {
      layers.push({ ...base, paint: "stroke" });
    } else {
      mask.push({
        d: layer.d,
        paint: layer.filled === "hole" ? "fill" : "stroke",
        strokeWidth: layer.strokeWidth,
        keep: false,
      });
    }
  }

  return { viewBox, lineCap, lineJoin, layers, mask };
}

/**
 * Keeps strokes the same width in pixels whatever size the icon is drawn at, like Lucide's `absoluteStrokeWidth`.
 * A regular stroke stays 2px wide at 48px instead of growing to 4px.
 */
export function withFixedStroke(
  icon: ResolvedIcon,
  size: number,
): ResolvedIcon {
  const width = Number(icon.viewBox.split(" ")[2]);
  if (!size || !width) {
    return icon;
  }
  const factor = width / size;
  return {
    ...icon,
    layers: icon.layers.map((layer) => ({
      ...layer,
      strokeWidth: layer.strokeWidth * factor,
    })),
    mask: icon.mask.map((shape) => ({
      ...shape,
      strokeWidth: shape.strokeWidth * factor,
    })),
  };
}

/**
 * The mask's rectangle: the viewBox grown by half on every side, so effects that scale or move layers past the viewBox aren't clipped by the mask.
 */
export function maskBounds(viewBox: string): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(" ").map(Number);
  return {
    x: x - width / 2,
    y: y - height / 2,
    width: width * 2,
    height: height * 2,
  };
}
