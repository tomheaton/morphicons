import type { Enclosure } from "morphicons";
import * as icons from "morphicons/icons";
import { MorphIcon } from "morphicons/react";

const VARIANTS: { enclosure?: Enclosure; fill?: boolean }[] = [
  {},
  { fill: true },
  { enclosure: "circle" },
  { enclosure: "circle", fill: true },
  { enclosure: "square" },
  { enclosure: "square", fill: true },
];

/** Every variant of one icon, labelled with its name, for docs pages. */
export function Variants({ icon = "heart" }: { icon?: keyof typeof icons }) {
  return (
    <div className="not-prose my-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {VARIANTS.map(({ enclosure, fill }) => {
        const name = [icon, enclosure, fill && "fill"]
          .filter(Boolean)
          .join(".");
        return (
          <figure
            key={name}
            className="flex flex-col items-center gap-3 rounded-xl border bg-fd-card px-2 pt-6 pb-4"
          >
            <MorphIcon
              icon={icons[icon]}
              enclosure={enclosure}
              fill={fill}
              size={36}
            />
            <figcaption className="font-mono text-xs text-fd-muted-foreground">
              {name}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
