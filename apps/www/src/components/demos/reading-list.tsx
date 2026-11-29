import type { IconData } from "morphicons";
import { bell, bookmark, gear, house } from "morphicons/icons";
import { MorphIcon } from "morphicons/react";
import type { ReactNode } from "react";
import {
  type Act,
  Bar,
  Count,
  Phone,
  Row,
  Stage,
  Text,
  Window,
} from "@/stageshow/kit";
import { useSiteTheme } from "./use-site-theme";
import "./reading-list.css";

// In place: one reading-list app on the desktop and on a phone, both drawing morphicons with the same component.
// The desktop window is the context, pinned top-left and off the bottom; the phone straddles its right edge over the rows' placeholder lines.
// A finger saves an article on the phone: its bookmark fills where it was tapped.
// A beat later the same row on the desktop fills too, and the Saved count rolls from 3 to 4.
// Tapping again unsaves it, so the loop ends where it began with a visible cause.
// Compact, the window would sit under the phone and hide its row, so the phone stands alone, pinned from the top.
//
// Real strings: the article's title, Saved and its count, the phone's title.
// Everything else is placeholder lines.

type S = { phone: boolean; desktop: boolean };

const initial: S = { phone: false, desktop: false };

const TITLE = "Designing an icon system";

const REST = { wide: { x: 600, y: 360 }, compact: { x: 300, y: 360 } };

async function script(a: Act<S>) {
  await a.wait(1200);

  a.mark("save");
  await a.click("phone-save");
  await a.set({ phone: true });
  await a.wait(700);
  await a.set({ desktop: true });
  await a.wait(2600);

  a.mark("unsave");
  await a.click("phone-save");
  await a.set({ phone: false });
  await a.wait(700);
  await a.set({ desktop: false });
  await a.wait(1600);
  await a.move(REST[a.layout]);
}

function Bookmark({ on, size }: { on: boolean; size: number }) {
  return (
    <span className="rl-bookmark" data-on={on || undefined}>
      <MorphIcon icon={bookmark} size={size} />
      <MorphIcon icon={bookmark} fill size={size} />
    </span>
  );
}

function NavItem({
  icon,
  label,
  current,
  children,
}: {
  icon: IconData;
  label: ReactNode;
  current?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="rl-nav" data-current={current || undefined}>
      <MorphIcon icon={icon} fill size={14} className="rl-nav__icon" />
      {label}
      {children}
    </div>
  );
}

// Placeholder rows; a title of 0 marks where the real article sits.
const DESKTOP_ROWS = [
  { id: "a", title: 214, meta: 64 },
  { id: "article", title: 0, meta: 0 },
  { id: "b", title: 176, meta: 52 },
  { id: "c", title: 232, meta: 70 },
  { id: "d", title: 158, meta: 58 },
  { id: "e", title: 196, meta: 66 },
];

const PHONE_ROWS = [
  { id: "a", title: 182 },
  { id: "article", title: 0 },
  { id: "b", title: 150 },
  { id: "c", title: 204 },
  { id: "d", title: 166 },
];

function Desktop({ s }: { s: S }) {
  return (
    <Window url="read.northwind.co" urlShape="pill" className="rl-window">
      <div className="rl-desktop">
        <aside className="rl-side">
          <NavItem icon={house} label={<Bar w={40} h={6} tone={3} />} />
          <NavItem icon={bookmark} label={<Text>Saved</Text>} current>
            <Count
              value={s.desktop ? 4 : 3}
              className="rl-nav__count"
              data-target="count"
            />
          </NavItem>
          <NavItem icon={bell} label={<Bar w={52} h={6} tone={3} />} />
          <NavItem icon={gear} label={<Bar w={46} h={6} tone={3} />} />
        </aside>
        <div className="rl-list">
          <Bar w={92} h={8} tone={4} className="rl-list__title" />
          {DESKTOP_ROWS.map((row) =>
            row.title === 0 ? (
              <div key={row.id} className="rl-row" data-target="desktop-row">
                <Bookmark on={s.desktop} size={16} />
                <span className="rl-row__body">
                  <Text className="rl-row__title">{TITLE}</Text>
                  <Bar w={84} h={5} tone={2} />
                </span>
              </div>
            ) : (
              <div key={row.id} className="rl-row">
                <Bookmark on={false} size={16} />
                <span className="rl-row__body">
                  <Bar w={row.title} h={6} tone={3} />
                  <Bar w={row.meta} h={5} tone={2} />
                </span>
              </div>
            ),
          )}
        </div>
      </div>
    </Window>
  );
}

function Handset({
  s,
  theme,
  width,
}: {
  s: S;
  theme: "light" | "dark";
  width: number;
}) {
  return (
    <Phone
      width={width}
      frame="pro"
      dark={theme === "dark"}
      className="rl-phone"
    >
      <div className="rl-screen">
        <div className="rl-screen__title">Reading list</div>
        {PHONE_ROWS.map(({ id, title: w }) =>
          w === 0 ? (
            <Row
              key={id}
              pad={14}
              title={<Text>{TITLE}</Text>}
              subtitle={<Bar w={96} h={6} tone={2} />}
            >
              <span className="rl-screen__save" data-target="phone-save">
                <Bookmark on={s.phone} size={24} />
              </span>
            </Row>
          ) : (
            <Row
              key={id}
              pad={14}
              title={<Bar w={w} h={8} tone={3} />}
              subtitle={<Bar w={w * 0.5} h={6} tone={2} />}
            >
              <span className="rl-screen__save">
                <Bookmark on={false} size={24} />
              </span>
            </Row>
          ),
        )}
      </div>
    </Phone>
  );
}

export default function ReadingList() {
  const theme = useSiteTheme();
  return (
    <Stage
      width={720}
      height={440}
      compact={{ below: 600, width: 358, height: 400 }}
      initial={initial}
      poster={{ phone: true, desktop: true }}
      script={script}
      theme={theme}
      accent="#0a84ff"
      cursor={{ at: REST, style: "touch" }}
      className="rl-stage"
    >
      {(s, _rect, layout) =>
        layout === "compact" ? (
          <Handset s={s} theme={theme} width={326} />
        ) : (
          <>
            <Desktop s={s} />
            <Handset s={s} theme={theme} width={268} />
          </>
        )
      }
    </Stage>
  );
}
