/** The effects every renderer can play, after SF Symbols' symbol effects. */
export type EffectName =
  | "bounce"
  | "pulse"
  | "scale"
  | "wiggle"
  | "rotate"
  | "breathe"
  | "variable-color"
  | "draw-on"
  | "draw-off";

export const EFFECTS: EffectName[] = [
  "bounce",
  "pulse",
  "scale",
  "wiggle",
  "rotate",
  "breathe",
  "variable-color",
  "draw-on",
  "draw-off",
];

export interface EffectOptions {
  /** Offset each layer's start, so the effect runs through the icon layer by layer. */
  byLayer?: boolean;
  /** Above 1 plays faster. Defaults to 1. */
  speed?: number;
}

/** One layer at one moment of an effect. */
export interface LayerFrame {
  /** Multiplies the layer's own opacity. */
  opacity: number;
  /** How much of the layer is drawn, from 0 to 1. */
  draw: number;
  /** An SVG transform in the icon's viewBox units, or an empty string for none. */
  transform: string;
}

const BASE_DURATION: Record<EffectName, number> = {
  bounce: 700,
  pulse: 1000,
  scale: 500,
  wiggle: 700,
  rotate: 1000,
  breathe: 1600,
  "variable-color": 1200,
  "draw-on": 800,
  "draw-off": 600,
};

const LAYER_STAGGER = 90;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const easeOut = (t: number): number => 1 - (1 - t) ** 3;
const easeIn = (t: number): number => t ** 3;
const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

const REST: LayerFrame = { opacity: 1, draw: 1, transform: "" };

/** How long an effect runs in milliseconds, for an icon with this many layers. */
export function effectDuration(
  name: EffectName,
  layerCount: number,
  { byLayer = false, speed = 1 }: EffectOptions = {},
): number {
  const stagger =
    byLayer || name === "variable-color"
      ? LAYER_STAGGER * Math.max(0, layerCount - 1)
      : 0;
  return (BASE_DURATION[name] + stagger) / speed;
}

const about = (cx: number, cy: number, inner: string): string =>
  `translate(${cx} ${cy}) ${inner} translate(${-cx} ${-cy})`;

/**
 * Every layer's frame at `time` milliseconds into an effect.
 * A pure function of time, so any renderer can drive it from its own animation loop, including React Native worklets.
 * Before 0 and after the effect's duration every layer is at rest.
 */
export function effectFrame(
  name: EffectName,
  time: number,
  layerCount: number,
  grid: number,
  { byLayer = false, speed = 1 }: EffectOptions = {},
): LayerFrame[] {
  const c = grid / 2;
  const duration = BASE_DURATION[name];
  return Array.from({ length: layerCount }, (_, i) => {
    const delay = byLayer ? i * LAYER_STAGGER : 0;
    const elapsed = time * speed - delay;
    if (name === "variable-color") {
      // Each layer lights in turn, then all settle back to full.
      const p = clamp(
        (time * speed) /
          (duration + LAYER_STAGGER * Math.max(0, layerCount - 1)),
      );
      if (p >= 1) {
        return REST;
      }
      const lit = Math.max(0, Math.sin(Math.PI * clamp(p * layerCount - i)));
      return { opacity: 0.35 + 0.65 * lit, draw: 1, transform: "" };
    }
    if (elapsed <= 0) {
      return name === "draw-on" ? { ...REST, draw: 0 } : REST;
    }
    const p = clamp(elapsed / duration);
    if (p >= 1) {
      return name === "draw-off" ? { ...REST, draw: 0 } : REST;
    }
    switch (name) {
      case "bounce": {
        // A quick squash, then a lift that settles like a spring.
        const lift =
          -grid * 0.12 * Math.exp(-4 * p) * Math.sin(2.5 * Math.PI * p);
        const squash =
          1 - 0.08 * Math.exp(-5 * p) * Math.sin(2.5 * Math.PI * p + Math.PI);
        return {
          ...REST,
          transform: `translate(0 ${lift}) ${about(c, grid, `scale(${1 / squash} ${squash})`)}`,
        };
      }
      case "pulse":
        return { ...REST, opacity: 1 - 0.6 * Math.sin(Math.PI * p) };
      case "scale":
        return {
          ...REST,
          transform: about(c, c, `scale(${1 + 0.2 * Math.sin(Math.PI * p)})`),
        };
      case "wiggle":
        return {
          ...REST,
          transform: about(
            c,
            c,
            `rotate(${14 * Math.exp(-3 * p) * Math.sin(4 * Math.PI * p)})`,
          ),
        };
      case "rotate":
        return {
          ...REST,
          transform: about(c, c, `rotate(${360 * easeInOut(p)})`),
        };
      case "breathe": {
        const s = Math.sin(Math.PI * p) ** 2;
        return {
          opacity: 1 - 0.2 * s,
          draw: 1,
          transform: about(c, c, `scale(${1 + 0.08 * s})`),
        };
      }
      case "draw-on":
        return { ...REST, draw: easeOut(p) };
      case "draw-off":
        return { ...REST, draw: 1 - easeIn(p) };
      default:
        return REST;
    }
  });
}
