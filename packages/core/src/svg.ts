import type { ResolvedIcon } from "./icon";

export interface SVGOptions {
  /** Width and height, as a number of pixels or any CSS length. */
  size?: number | string;
  color?: string;
  /** Accessible name. Without one, the icon is hidden from assistive technology. */
  label?: string;
}

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Renders a resolved icon to SVG markup, for plain HTML, server rendering or sprite sheets. */
export function toSVG(
  { viewBox, d, fillRule }: ResolvedIcon,
  { size = 24, color = "currentColor", label }: SVGOptions = {},
): string {
  const accessibility = label
    ? `role="img" aria-label="${escapeAttribute(label)}"`
    : `aria-hidden="true"`;
  const sizeValue = escapeAttribute(String(size));
  const rule = fillRule === "evenodd" ? ` fill-rule="evenodd"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizeValue}" height="${sizeValue}" viewBox="${viewBox}" fill="${escapeAttribute(color)}" ${accessibility}><path d="${escapeAttribute(d)}"${rule}/></svg>`;
}
