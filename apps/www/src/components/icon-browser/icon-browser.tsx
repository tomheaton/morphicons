import {
  EFFECTS,
  type Enclosure,
  type RenderingMode,
  resolveIcon,
  type Scale,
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
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_STATE,
  type EditorState,
  reactCode,
  variantName,
} from "./code";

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
  return (
    <div className="grid grid-cols-1 gap-4 rounded-xl border bg-fd-card/50 p-4 sm:grid-cols-2 xl:grid-cols-3">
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
      <label className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
        Weight
        <select
          value={state.weight}
          onChange={(event) => update({ weight: event.target.value as Weight })}
          className={selectClass}
        >
          {WEIGHT_NAMES.map((weight) => (
            <option key={weight} value={weight}>
              {weight}
            </option>
          ))}
        </select>
      </label>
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
      <label className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground">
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
      <div className="flex flex-col gap-1.5 text-xs font-medium text-fd-muted-foreground sm:col-span-2 xl:col-span-3">
        Colour
        <div className="flex flex-wrap items-center gap-2">
          {state.mode === "palette" ? (
            state.colors.map((value, index) => (
              <input
                // biome-ignore lint/suspicious/noArrayIndexKey: the three palette slots are fixed
                key={index}
                type="color"
                value={value}
                aria-label={["Primary", "Secondary", "Tertiary"][index]}
                onChange={(event) => {
                  const colors = [...state.colors] as EditorState["colors"];
                  colors[index] = event.target.value;
                  update({ colors });
                }}
                className="h-8 w-10 cursor-pointer rounded border bg-transparent"
              />
            ))
          ) : (
            <>
              <input
                type="color"
                value={state.color || "#888888"}
                aria-label="Colour"
                onChange={(event) => update({ color: event.target.value })}
                className="h-8 w-10 cursor-pointer rounded border bg-transparent"
              />
              <button
                type="button"
                onClick={() => update({ color: "" })}
                disabled={!state.color}
                className="rounded-md border px-2 py-1 text-xs disabled:opacity-50"
              >
                Use text colour
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => update(DEFAULT_STATE)}
            className="ml-auto rounded-md border px-2 py-1 text-xs"
          >
            Reset all
          </button>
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
