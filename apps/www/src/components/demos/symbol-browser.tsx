import type { Enclosure, IconData } from "morphicons";
import * as icons from "morphicons/icons";
import { MorphIcon } from "morphicons/react";
import type { CSSProperties, ReactNode } from "react";
import {
  type Act,
  Bar,
  type Layout,
  Segmented,
  Stage,
  Swap,
  Text,
  Window,
} from "@/stageshow/kit";
import { useSiteTheme } from "./use-site-theme";
import "./symbol-browser.css";

// The hero: a symbol browser, morphicons' own catalogue app, in a desktop window.
// The grid of symbols is the context and the toolbar's two controls are the story.
// The cursor picks Fill, then Circle, then Square, and every symbol in the grid changes in place, its name rolling to match.
// It puts both controls back, so the loop ends where it began with a visible cause.
//
// Real strings: the controls' labels, the view title and the symbols' names, which are the subject.
// The sidebar's other categories are placeholder lines.
// Icons: morphicons' own, drawn by its React component.

type S = { fill: boolean; enclosure: number };

const ENCLOSURES: (Enclosure | undefined)[] = [undefined, "circle", "square"];

const SYMBOLS: [string, IconData][] = [
  ["sun", icons.sun],
  ["moon", icons.moon],
  ["cloud", icons.cloud],
  ["lightning", icons.lightning],
  ["star", icons.star],
  ["heart", icons.heart],
  ["bell", icons.bell],
  ["bookmark", icons.bookmark],
  ["house", icons.house],
  ["person", icons.person],
  ["envelope", icons.envelope],
  ["chat", icons.chat],
  ["camera", icons.camera],
  ["calendar", icons.calendar],
  ["folder", icons.folder],
  ["gear", icons.gear],
  ["lock", icons.lock],
  ["flag", icons.flag],
  ["trash", icons.trash],
  ["play", icons.play],
];

// Wide, the selection sits in the second row; compact shows fewer rows, so it moves into the first.
const SELECTED = { wide: "heart", compact: "moon" } as const;

const initial: S = { fill: false, enclosure: 0 };

const REST = { at: "grid", x: 0.55, y: 0.5 };

async function script(a: Act<S>) {
  await a.wait(1200);

  a.mark("fill");
  await a.move({ at: "seg-fill", x: 0.5, y: 0.82 });
  await a.click();
  await a.set({ fill: true });
  await a.wait(1600);

  a.mark("circle");
  await a.move({ at: "seg-circle", x: 0.5, y: 0.82 });
  await a.click();
  await a.set({ enclosure: 1 });
  await a.wait(1800);

  a.mark("square");
  await a.move({ at: "seg-square", x: 0.5, y: 0.82 });
  await a.click();
  await a.set({ enclosure: 2 });
  await a.wait(1800);

  // Put both controls back, so the grid returns to where the loop began.
  a.mark("reset");
  await a.move({ at: "seg-none", x: 0.5, y: 0.82 });
  await a.click();
  await a.set({ enclosure: 0 });
  await a.wait(900);
  await a.move({ at: "seg-outline", x: 0.5, y: 0.82 });
  await a.click();
  await a.set({ fill: false });
  await a.wait(900);
  await a.move(REST);
  await a.wait(600);
}

function symbolName(name: string, s: S): string {
  const enclosure = ENCLOSURES[s.enclosure];
  return [name, enclosure, s.fill && "fill"].filter(Boolean).join(".");
}

/** Every variant stays mounted and crossfades, so a symbol changes in place instead of blinking. */
function Glyph({ icon, s, size }: { icon: IconData; s: S; size: number }) {
  return (
    <span className="mb-symbol" style={{ width: size, height: size }}>
      {ENCLOSURES.flatMap((enclosure, e) =>
        [false, true].map((fill) => (
          <MorphIcon
            key={`${enclosure ?? "none"}-${fill}`}
            icon={icon}
            enclosure={enclosure}
            fill={fill}
            size={size}
            data-on={(s.enclosure === e && s.fill === fill) || undefined}
          />
        )),
      )}
    </span>
  );
}

function Controls({ s }: { s: S }) {
  return (
    <div className="mb-controls">
      <Segmented
        className="mb-seg"
        items={["Outline", "Fill"]}
        value={s.fill ? 1 : 0}
        targets={["seg-outline", "seg-fill"]}
        cursor="pointer"
      />
      <Segmented
        className="mb-seg"
        items={["None", "Circle", "Square"]}
        value={s.enclosure}
        targets={["seg-none", "seg-circle", "seg-square"]}
        cursor="pointer"
      />
    </div>
  );
}

function Sidebar() {
  const item = (icon: IconData, label: ReactNode, current?: boolean) => (
    <div className="mb-side__item" data-current={current || undefined}>
      <MorphIcon icon={icon} fill size={14} className="mb-side__icon" />
      {label}
    </div>
  );
  return (
    <div className="mb-side">
      <Bar w={48} h={5} tone={3} className="mb-side__label" />
      {item(icons.folder, <Text>All</Text>, true)}
      {item(icons.star, <Bar w={52} h={6} tone={3} />)}
      {item(icons.cloud, <Bar w={44} h={6} tone={3} />)}
      {item(icons.chat, <Bar w={70} h={6} tone={3} />)}
      {item(icons.camera, <Bar w={50} h={6} tone={3} />)}
      {item(icons.house, <Bar w={38} h={6} tone={3} />)}
      <Bar w={40} h={5} tone={3} className="mb-side__label" />
      {item(icons.bookmark, <Bar w={58} h={6} tone={3} />)}
      {item(icons.flag, <Bar w={46} h={6} tone={3} />)}
      {item(icons.heart, <Bar w={62} h={6} tone={3} />)}
      <Bar w={56} h={5} tone={3} className="mb-side__label" />
      {item(icons.person, <Bar w={48} h={6} tone={3} />)}
      {item(icons.envelope, <Bar w={66} h={6} tone={3} />)}
      {item(icons.calendar, <Bar w={40} h={6} tone={3} />)}
      {item(icons.lock, <Bar w={54} h={6} tone={3} />)}
      {item(icons.gear, <Bar w={44} h={6} tone={3} />)}
    </div>
  );
}

function Grid({ s, layout }: { s: S; layout: Layout }) {
  const compact = layout === "compact";
  return (
    <div className="mb-grid">
      {SYMBOLS.map(([name, icon], i) => (
        <div
          key={name}
          className="mb-tile"
          data-selected={name === SELECTED[layout] || undefined}
          style={{ "--delay": `${i * 14}ms` } as CSSProperties}
        >
          <span className="mb-tile__face">
            <Glyph icon={icon} s={s} size={compact ? 24 : 30} />
          </span>
          <Swap id={symbolName(name, s)} className="mb-tile__name">
            {symbolName(name, s)}
          </Swap>
        </div>
      ))}
    </div>
  );
}

export default function SymbolBrowser() {
  const theme = useSiteTheme();
  return (
    <Stage
      width={1040}
      height={560}
      compact={{ below: 720, width: 358, height: 340 }}
      initial={initial}
      poster={{ fill: true, enclosure: 1 }}
      script={script}
      theme={theme}
      fidelity="standard"
      accent="#0a84ff"
      cursor={{
        at: REST,
        style: "real",
      }}
      className="mb-stage"
    >
      {(s, _rect, layout) =>
        layout === "compact" ? (
          <Window className="mb-window">
            <div className="mb-body">
              <Controls s={s} />
              <div data-target="grid">
                <Grid s={s} layout={layout} />
              </div>
            </div>
          </Window>
        ) : (
          <Window
            title="All"
            sidebar={<Sidebar />}
            sidebarWidth={196}
            toolbar={<Controls s={s} />}
            className="mb-window"
          >
            <div className="mb-body" data-target="grid">
              <Grid s={s} layout={layout} />
            </div>
          </Window>
        )
      }
    </Stage>
  );
}
