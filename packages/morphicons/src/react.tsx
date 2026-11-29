import {
  type IconData,
  type ResolveOptions,
  resolveIcon,
} from "@morphicons/core";
import { type ReactElement, type SVGProps, useMemo } from "react";

export interface MorphIconProps
  extends ResolveOptions,
    Omit<SVGProps<SVGSVGElement>, "fill" | "children"> {
  icon: IconData;
  /** Width and height, as a number of pixels or any CSS length. Defaults to 24. */
  size?: number | string;
  /** Defaults to `currentColor`, so the icon follows the surrounding text colour. */
  color?: string;
  /** Accessible name. Without one, the icon is hidden from assistive technology. */
  label?: string;
}

export function MorphIcon({
  icon,
  fill,
  enclosure,
  size = 24,
  color = "currentColor",
  label,
  ...props
}: MorphIconProps): ReactElement {
  const { viewBox, d, fillRule } = useMemo(
    () => resolveIcon(icon, { fill, enclosure }),
    [icon, fill, enclosure],
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      fill={color}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...props}
    >
      <path d={d} fillRule={fillRule} />
    </svg>
  );
}
