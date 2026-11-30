import type { EffectName, IconData } from "morphicons";
import { bell, gear, heart, lightning, star, sun } from "morphicons/icons";
import { MorphIcon } from "morphicons/react";
import { useState } from "react";

const EXAMPLES: { effect: EffectName; icon: IconData; byLayer?: boolean }[] = [
  { effect: "bounce", icon: bell },
  { effect: "pulse", icon: heart },
  { effect: "scale", icon: star },
  { effect: "wiggle", icon: bell },
  { effect: "rotate", icon: gear },
  { effect: "breathe", icon: heart },
  { effect: "variable-color", icon: sun },
  { effect: "draw-on", icon: lightning, byLayer: true },
  { effect: "draw-on", icon: sun, byLayer: true },
];

/** Every effect on a fitting icon. Hovering or focusing a tile plays its effect again. */
export default function EffectsPlayground() {
  const [plays, setPlays] = useState<number[]>(() => EXAMPLES.map(() => 0));
  const play = (i: number) =>
    setPlays((counts) =>
      counts.map((count, j) => (j === i ? count + 1 : count)),
    );

  return (
    <div className="grid grid-cols-3 gap-3">
      {EXAMPLES.map(({ effect, icon, byLayer }, i) => (
        <button
          // Two tiles play draw-on, so the index tells them apart.
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
          key={i}
          type="button"
          onPointerEnter={() => play(i)}
          onFocus={() => play(i)}
          onClick={() => play(i)}
          className="flex flex-col items-center gap-3 rounded-2xl border bg-fd-card px-2 pt-7 pb-4 text-fd-foreground"
        >
          <MorphIcon
            icon={icon}
            size={44}
            weight="medium"
            mode={effect === "variable-color" ? "hierarchical" : undefined}
            effect={effect}
            byLayer={byLayer}
            trigger={plays[i]}
          />
          <span className="font-mono text-xs text-fd-muted-foreground">
            {effect}
            {byLayer ? " by layer" : ""}
          </span>
        </button>
      ))}
    </div>
  );
}
