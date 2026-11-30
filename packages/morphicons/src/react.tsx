import {
  type EffectName,
  type EffectOptions,
  effectDuration,
  effectFrame,
  type IconData,
  maskBounds,
  type Paint,
  type ResolveOptions,
  resolveIcon,
  withFixedStroke,
} from "@morphicons/core";
import {
  type ReactElement,
  type SVGProps,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";

export interface MorphIconProps
  extends ResolveOptions,
    EffectOptions,
    Omit<
      SVGProps<SVGSVGElement>,
      "fill" | "children" | "scale" | "mode" | "color" | "speed" | "strokeWidth"
    > {
  icon: IconData;
  /** Width and height, as a number of pixels or any CSS length. Defaults to 24. */
  size?: number | string;
  /** Accessible name. Without one, the icon is hidden from assistive technology. */
  label?: string;
  /** Keep strokes the same width in pixels at any numeric `size`, like Lucide's `absoluteStrokeWidth`. */
  absoluteStrokeWidth?: boolean;
  /** An effect to play when the icon mounts, and again whenever `trigger` changes. */
  effect?: EffectName;
  /** Replays the effect when it changes, for example a counter bumped on click. */
  trigger?: unknown;
  /** Repeat the effect until it is removed. */
  repeat?: boolean;
}

const paintProps = (paint: Paint, color: string, strokeWidth: number) => ({
  fill: paint === "stroke" ? "none" : color,
  stroke: paint === "fill" ? "none" : color,
  strokeWidth,
});

export function MorphIcon({
  icon,
  fill,
  enclosure,
  weight,
  scale,
  mode,
  strokes,
  strokeWidth,
  color,
  colors,
  size = 24,
  label,
  absoluteStrokeWidth = false,
  effect,
  trigger,
  repeat = false,
  byLayer,
  speed,
  ...props
}: MorphIconProps): ReactElement {
  const resolved = useMemo(() => {
    const base = resolveIcon(icon, {
      fill,
      enclosure,
      weight,
      scale,
      mode,
      strokes,
      strokeWidth,
      color,
      colors,
    });
    return absoluteStrokeWidth && typeof size === "number"
      ? withFixedStroke(base, size)
      : base;
  }, [
    icon,
    fill,
    enclosure,
    weight,
    scale,
    mode,
    strokes,
    strokeWidth,
    color,
    colors,
    absoluteStrokeWidth,
    size,
  ]);
  const maskId = `mi${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const groups = useRef<(SVGGElement | null)[]>([]);
  const paths = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    // `trigger` is read so a new value replays the effect.
    void trigger;
    if (!effect) {
      return;
    }
    const count = resolved.layers.length;
    const grid = icon.grid;
    const options = { byLayer, speed };
    const duration = effectDuration(effect, count, options);
    const reduced =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return;
    }

    const apply = (time: number): void => {
      const frames = effectFrame(effect, time, count, grid, options);
      frames.forEach((frame, i) => {
        const group = groups.current[i];
        const path = paths.current[i];
        const layer = resolved.layers[i];
        if (!group || !path || !layer) {
          return;
        }
        if (frame.transform) {
          group.setAttribute("transform", frame.transform);
        } else {
          group.removeAttribute("transform");
        }
        group.style.opacity = frame.opacity === 1 ? "" : String(frame.opacity);
        if (frame.draw < 1 && layer.length > 0) {
          path.style.strokeDasharray = `${layer.length} ${layer.length}`;
          path.style.strokeDashoffset = String(layer.length * (1 - frame.draw));
          path.style.fillOpacity = String(frame.draw);
        } else {
          path.style.strokeDasharray = "";
          path.style.strokeDashoffset = "";
          path.style.fillOpacity = "";
        }
      });
    };

    let start: number | null = null;
    let id = requestAnimationFrame(function tick(now) {
      start ??= now;
      const elapsed = now - start;
      apply(repeat ? elapsed % duration : Math.min(elapsed, duration));
      if (repeat || elapsed < duration) {
        id = requestAnimationFrame(tick);
      }
    });
    return () => {
      cancelAnimationFrame(id);
      apply(duration + 1);
    };
  }, [effect, trigger, repeat, byLayer, speed, resolved, icon.grid]);

  const { x, y, width: w, height: h } = maskBounds(resolved.viewBox);
  const layers = resolved.layers.map((layer, i) => (
    <g
      // Layers are positional: the same icon always has the same layers in the same order.
      // biome-ignore lint/suspicious/noArrayIndexKey: see above
      key={i}
      ref={(el) => {
        groups.current[i] = el;
      }}
      opacity={layer.opacity === 1 ? undefined : layer.opacity}
    >
      <path
        ref={(el) => {
          paths.current[i] = el;
        }}
        d={layer.d}
        {...paintProps(layer.paint, layer.color, layer.strokeWidth)}
      />
    </g>
  ));

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={resolved.viewBox}
      // Effects such as scale and bounce move layers past the viewBox.
      overflow="visible"
      strokeLinecap={resolved.lineCap}
      strokeLinejoin={resolved.lineJoin}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...props}
    >
      {resolved.mask.length > 0 ? (
        <>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={x}
            y={y}
            width={w}
            height={h}
          >
            <rect x={x} y={y} width={w} height={h} fill="#fff" />
            {resolved.mask.map((shape) => (
              <path
                key={`${shape.keep}-${shape.d}`}
                d={shape.d}
                {...paintProps(
                  shape.paint,
                  shape.keep ? "#fff" : "#000",
                  shape.strokeWidth,
                )}
              />
            ))}
          </mask>
          <g mask={`url(#${maskId})`}>{layers}</g>
        </>
      ) : (
        layers
      )}
    </svg>
  );
}
