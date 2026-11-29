import type { Enclosure, IconData } from "morphicons";
import { moon, sun } from "morphicons/icons";
import { MorphIcon } from "morphicons/react";
import { useState } from "react";
import "./App.css";

const icons: [string, IconData][] = [
  ["sun", sun],
  ["moon", moon],
];
const enclosures: (Enclosure | undefined)[] = [undefined, "circle", "square"];

export default function App() {
  const [fill, setFill] = useState(false);

  return (
    <main>
      <h1>morphicons</h1>
      <label className="toggle">
        <input
          type="checkbox"
          checked={fill}
          onChange={(event) => setFill(event.target.checked)}
        />
        Fill
      </label>
      <div className="grid">
        {icons.map(([name, icon]) =>
          enclosures.map((enclosure) => {
            const id = [name, enclosure, fill && "fill"]
              .filter(Boolean)
              .join(".");
            return (
              <figure key={id}>
                <MorphIcon
                  icon={icon}
                  enclosure={enclosure}
                  fill={fill}
                  size={48}
                  label={id}
                />
                <figcaption>
                  <code>{id}</code>
                </figcaption>
              </figure>
            );
          }),
        )}
      </div>
    </main>
  );
}
