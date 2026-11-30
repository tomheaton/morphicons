import {
  maskBounds,
  type Paint,
  type ResolvedIcon,
  withFixedStroke,
} from "./icon.ts";

export interface SVGOptions {
  /** Width and height, as a number of pixels or any CSS length. */
  size?: number | string;
  /** Accessible name. Without one, the icon is hidden from assistive technology. */
  label?: string;
  /** Keep strokes the same width in pixels at any numeric `size`, like Lucide's `absoluteStrokeWidth`. */
  absoluteStrokeWidth?: boolean;
  /** The mask's id. Give each icon on a page its own when they have masks. Defaults to `mi-mask`. */
  id?: string;
}

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const paintAttributes = (
  paint: Paint,
  color: string,
  strokeWidth: number,
): string => {
  const fill = paint === "stroke" ? "none" : escapeAttribute(color);
  const stroke = paint === "fill" ? "none" : escapeAttribute(color);
  return `fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"`;
};

/** Renders a resolved icon to SVG markup, for plain HTML, server rendering or sprite sheets. */
export function toSVG(
  icon: ResolvedIcon,
  {
    size = 24,
    label,
    id = "mi-mask",
    absoluteStrokeWidth = false,
  }: SVGOptions = {},
): string {
  const { viewBox, lineCap, lineJoin, layers, mask } =
    absoluteStrokeWidth && typeof size === "number"
      ? withFixedStroke(icon, size)
      : icon;
  const accessibility = label
    ? `role="img" aria-label="${escapeAttribute(label)}"`
    : `aria-hidden="true"`;
  const sizeValue = escapeAttribute(String(size));
  const maskId = escapeAttribute(id);

  const paths = layers
    .map((layer) => {
      const opacity = layer.opacity === 1 ? "" : ` opacity="${layer.opacity}"`;
      return `<path d="${escapeAttribute(layer.d)}" ${paintAttributes(layer.paint, layer.color, layer.strokeWidth)}${opacity}/>`;
    })
    .join("");

  let body = paths;
  if (mask.length > 0) {
    const { x, y, width: w, height: h } = maskBounds(viewBox);
    const shapes = mask
      .map(
        (shape) =>
          `<path d="${escapeAttribute(shape.d)}" ${paintAttributes(shape.paint, shape.keep ? "#fff" : "#000", shape.strokeWidth)}/>`,
      )
      .join("");
    body = `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${shapes}</mask><g mask="url(#${maskId})">${paths}</g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizeValue}" height="${sizeValue}" viewBox="${viewBox}" stroke-linecap="${lineCap}" stroke-linejoin="${lineJoin}" overflow="visible" ${accessibility}>${body}</svg>`;
}
