import {
  EFFECTS,
  type Enclosure,
  type RenderingMode,
  resolveIcon,
  type Scale,
  type Strokes,
  toSVG,
  WEIGHTS,
  type Weight,
} from "morphicons";
import * as icons from "morphicons/icons";
import {
  CATEGORIES,
  type Category,
  METADATA,
  searchIcons,
} from "morphicons/metadata";
import { MorphIcon } from "morphicons/react";
import {
  type ReactNode,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_STATE,
  type EditorState,
  reactCode,
  variantName,
} from "./code";
import { ColourPicker } from "./colour-picker";

type IconName = keyof typeof icons;

const ICONS = icons as Record<string, (typeof icons)[IconName]>;
const WEIGHT_NAMES = Object.keys(WEIGHTS) as Weight[];
const COUNTS = Object.fromEntries(
  CATEGORIES.map((category) => [
    category,
    Object.values(METADATA).filter((meta) => meta.categories.includes(category))
      .length,
  ]),
) as Record<Category, number>;

const readParams = () => {
  const params = new URLSearchParams(window.location.search);
  const category = params.get("category");
  return {
    query: params.get("q") ?? "",
    category: CATEGORIES.includes(category as Category)
      ? (category as Category)
      : undefined,
    selected: params.get("icon") ?? undefined,
  };
};

/** Every icon, with fuzzy search, category filters and a live editor for its variants, weight, colour and effects. */
export function IconBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>();
  const [selected, setSelected] = useState<string>();
  const [state, setState] = useState<EditorState>(DEFAULT_STATE);
  const [replay, setReplay] = useState(0);
  const deferredQuery = useDeferredValue(query);

  // Restore the search from the URL once, then keep the URL in step so a view can be shared.
  useEffect(() => {
    const initial = readParams();
    setQuery(initial.query);
    setCategory(initial.category);
    setSelected(
      initial.selected && initial.selected in ICONS
        ? initial.selected
        : undefined,
    );
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    if (selected) params.set("icon", selected);
    const search = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${search ? `?${search}` : ""}`,
    );
  }, [query, category, selected]);

  const results = useMemo(
    () => searchIcons(deferredQuery, { category }).map((result) => result.name),
    [deferredQuery, category],
  );

  const update = (patch: Partial<EditorState>) =>
    setState((current) => ({ ...current, ...patch }));

  const iconProps = {
    fill: state.fill,
    enclosure: state.enclosure,
    weight: state.weight,
    scale: state.scale,
    mode: state.mode,
    strokes: state.strokes,
    strokeWidth: state.strokeWidth,
    absoluteStrokeWidth: state.absoluteStrokeWidth,
    color: state.color || undefined,
    colors: state.mode === "palette" ? state.colors : undefined,
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Icons</h1>
          <p className="mt-1 text-fd-muted-foreground">
            {Object.keys(ICONS).length} icons. Search by name or meaning, then
            pick one to see its code.
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search icons, like “settings” or “dark mode”"
          aria-label="Search icons"
          className="w-full rounded-lg border bg-fd-card px-4 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
        />

        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Category</legend>
          <Chip active={!category} onClick={() => setCategory(undefined)}>
            All
          </Chip>
          {CATEGORIES.map((name) => (
            <Chip
              key={name}
              active={category === name}
              onClick={() => setCategory(category === name ? undefined : name)}
            >
              {name} <span className="opacity-60">{COUNTS[name]}</span>
            </Chip>
          ))}
        </fieldset>

        <Controls state={state} update={update} />

        {results.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-fd-muted-foreground">
            No icons match “{deferredQuery}”{category ? ` in ${category}` : ""}.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
            {results.map((name) => {
              const icon = ICONS[name];
              if (!icon) return null;
              return (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => setSelected(name)}
                    aria-pressed={selected === name}
                    className="flex w-full flex-col items-center gap-3 rounded-xl border bg-fd-card px-2 pt-5 pb-3 transition-colors hover:bg-fd-accent aria-pressed:border-fd-primary aria-pressed:bg-fd-accent"
                  >
                    <MorphIcon icon={icon} size={state.size} {...iconProps} />
                    <span className="w-full truncate font-mono text-xs text-fd-muted-foreground">
                      {variantName(name, state)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <aside className="lg:sticky lg:top-20 lg:h-fit lg:w-80">
        {selected && ICONS[selected] ? (
          <Detail
            name={selected}
            state={state}
            iconProps={iconProps}
            replay={replay}
            onReplay={() => setReplay((count) => count + 1)}
            update={update}
          />
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-fd-muted-foreground">
            Pick an icon to see it large, with its code.
          </p>
        )}
      </aside>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="rounded-full border px-3 py-1 text-sm capitalize transition-colors hover:bg-fd-accent aria-pressed:border-fd-primary aria-pressed:bg-fd-primary aria-pressed:text-fd-primary-foreground"
    >
      {children}
    </button>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-medium text-fd-muted-foreground">
        {label}
      </legend>
      <div className="flex rounded-lg border p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className="flex-1 rounded-md px-2 py-1 text-sm whitespace-nowrap transition-colors aria-pressed:bg-fd-accent aria-pressed:font-medium"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const selectClass =
  "w-full rounded-lg border bg-fd-card px-2 py-1.5 text-sm capitalize";

function Controls({
  state,
  update,
}: {
  state: EditorState;
  update: (patch: Partial<EditorState>) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const summary = [
    state.fill ? "Fill" : "Outline",
    state.enclosure,
    state.strokeWidth === undefined
      ? state.weight
      : `${state.strokeWidth} stroke`,
    state.mode !== "monochrome" && state.mode,
  ]
    .filter(Boolean)
    .join(" · ");

  // On phones the controls fold behind a summary button, so the icons stay near the top of the page.
  return (
    <div className="rounded-xl border bg-fd-card/50">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm sm:hidden"
      >
        <span>
          <span className="font-medium">Customise</span>
          <span className="ml-2 text-fd-muted-foreground capitalize">
            {summary}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <div
        id={panelId}
        className={`${open ? "grid" : "hidden"} grid-cols-1 gap-4 border-t p-4 sm:grid sm:grid-cols-2 sm:border-t-0 xl:grid-cols-3`}
      >
        <Segmented
          label="Style"
          value={state.fill ? "fill" : "outline"}
          options={[
            { value: "outline", label: "Outline" },
            { value: "fill", label: "Fill" },
          ]}
          onChange={(value) => update({ fill: value === "fill" })}
        />
        <Segmented<"none" | Enclosure>
          label="Container"
          value={state.enclosure ?? "none"}
          options={[
            { value: "none", label: "None" },
            { value: "circle", label: "Circle" },
            { value: "square", label: "Square" },
          ]}
          onChange={(value) =>
            update({ enclosure: value === "none" ? undefined : value })
          }
        />
        <Segmented<Scale>
          label="Scale"
          value={state.scale}
          options={[
            { value: "small", label: "S" },
            { value: "medium", label: "M" },
            { value: "large", label: "L" },
          ]}
          onChange={(scale) => update({ scale })}
        />
        <Segmented<Strokes>
          label="Strokes"
          value={state.strokes}
          options={[
            { value: "rounded", label: "Rounded" },
            { value: "square", label: "Square" },
          ]}
          onChange={(strokes) => update({ strokes })}
        />
        <div className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
          <label className="flex flex-col gap-1.5">
            Weight
            <select
              value={state.strokeWidth === undefined ? state.weight : "custom"}
              onChange={(event) =>
                update({
                  weight: event.target.value as Weight,
                  strokeWidth: undefined,
                })
              }
              className={selectClass}
            >
              {WEIGHT_NAMES.map((weight) => (
                <option key={weight} value={weight}>
                  {weight}
                </option>
              ))}
              {state.strokeWidth !== undefined && (
                <option value="custom" disabled>
                  Custom
                </option>
              )}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            Stroke width: {state.strokeWidth ?? WEIGHTS[state.weight]}
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.25}
              value={state.strokeWidth ?? WEIGHTS[state.weight]}
              onChange={(event) =>
                update({ strokeWidth: Number(event.target.value) })
              }
              className="accent-fd-primary"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
          Rendering
          <select
            value={state.mode}
            onChange={(event) =>
              update({ mode: event.target.value as RenderingMode })
            }
            className={selectClass}
          >
            <option value="monochrome">Monochrome</option>
            <option value="hierarchical">Hierarchical</option>
            <option value="palette">Palette</option>
          </select>
        </label>
        <div className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
          <label className="flex flex-col gap-1.5">
            Size: {state.size}px
            <input
              type="range"
              min={16}
              max={96}
              step={4}
              value={state.size}
              onChange={(event) => update({ size: Number(event.target.value) })}
              className="accent-fd-primary"
            />
          </label>
          <label className="flex items-center gap-2 font-normal">
            <input
              type="checkbox"
              checked={state.absoluteStrokeWidth}
              onChange={(event) =>
                update({ absoluteStrokeWidth: event.target.checked })
              }
              className="accent-fd-primary"
            />
            Keep stroke width as size changes
          </label>
        </div>
        <div className="flex flex-col gap-2 text-xs font-medium text-fd-muted-foreground sm:col-span-2 xl:col-span-3">
          <div className="flex items-center justify-between">
            Colour
            <button
              type="button"
              onClick={() => update(DEFAULT_STATE)}
              className="rounded-md px-2 py-1 text-xs text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
            >
              Reset all
            </button>
          </div>
          {state.mode === "palette" ? (
            (["Primary", "Secondary", "Tertiary"] as const).map(
              (role, index) => (
                <div key={role} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 font-normal">{role}</span>
                  <ColourPicker
                    label={role}
                    value={state.colors[index] ?? ""}
                    onChange={(value) => {
                      const colors = [...state.colors] as EditorState["colors"];
                      colors[index] = value;
                      update({ colors });
                    }}
                  />
                </div>
              ),
            )
          ) : (
            <ColourPicker
              label="Colour"
              value={state.color}
              allowText
              onChange={(color) => update({ color })}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Detail({
  name,
  state,
  iconProps,
  replay,
  onReplay,
  update,
}: {
  name: string;
  state: EditorState;
  iconProps: Parameters<typeof resolveIcon>[1];
  replay: number;
  onReplay: () => void;
  update: (patch: Partial<EditorState>) => void;
}) {
  const icon = ICONS[name];
  const meta = METADATA[name];
  if (!icon || !meta) return null;

  const react = reactCode(name, state);
  const svg = toSVG(resolveIcon(icon, iconProps), {
    size: state.size,
    label: name,
    id: `${name}-mask`,
  });

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-fd-card p-4">
      <div className="flex aspect-square items-center justify-center rounded-lg border bg-fd-background">
        <MorphIcon
          icon={icon}
          size={128}
          label={name}
          effect={state.effect}
          trigger={replay}
          {...iconProps}
        />
      </div>
      <div>
        <h2 className="font-mono text-lg font-medium">
          {variantName(name, state)}
        </h2>
        <p className="mt-1 text-sm text-fd-muted-foreground capitalize">
          {meta.categories.join(", ")}
        </p>
        <p className="mt-2 text-xs text-fd-muted-foreground">
          Also found by: {meta.aliases.join(", ")}
        </p>
      </div>

      <div className="flex items-end gap-2">
        <label className="flex flex-1 flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
          Effect
          <select
            value={state.effect ?? ""}
            onChange={(event) => {
              update({
                effect: (event.target.value ||
                  undefined) as EditorState["effect"],
              });
              onReplay();
            }}
            className={selectClass}
          >
            <option value="">None</option>
            {EFFECTS.map((effect) => (
              <option key={effect} value={effect}>
                {effect.replace("-", " ")}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onReplay}
          disabled={!state.effect}
          className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
        >
          Play
        </button>
      </div>

      <CodeBlock label="React" code={react} />
      <CodeBlock label="SVG" code={svg} />
    </div>
  );
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs font-medium text-fd-muted-foreground">
        {label}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(code).then(() => setCopied(true));
          }}
          className="rounded-md border px-2 py-0.5"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-h-48 overflow-auto rounded-lg border bg-fd-background p-3 font-mono text-xs whitespace-pre">
        {code}
      </pre>
    </div>
  );
}
