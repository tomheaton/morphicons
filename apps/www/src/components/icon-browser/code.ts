import type {
  EffectName,
  Enclosure,
  RenderingMode,
  Scale,
  Strokes,
  Weight,
} from "morphicons";

/** Every setting the editor controls. */
export interface EditorState {
  fill: boolean;
  enclosure?: Enclosure;
  weight: Weight;
  scale: Scale;
  mode: RenderingMode;
  strokes: Strokes;
  /** An exact stroke width, or undefined to follow the weight. */
  strokeWidth?: number;
  absoluteStrokeWidth: boolean;
  color: string;
  colors: [string, string, string];
  size: number;
  effect?: EffectName;
}

export const DEFAULT_STATE: EditorState = {
  fill: false,
  enclosure: undefined,
  weight: "regular",
  scale: "medium",
  mode: "monochrome",
  strokes: "rounded",
  strokeWidth: undefined,
  absoluteStrokeWidth: false,
  color: "",
  colors: ["#0a84ff", "#30d158", "#ff9f0a"],
  size: 32,
  effect: undefined,
};

/** The SF Symbols-style name for an icon variant, such as `heart.circle.fill`. */
export const variantName = (
  name: string,
  { enclosure, fill }: EditorState,
): string => [name, enclosure, fill && "fill"].filter(Boolean).join(".");

/** React code for the icon with only the props that differ from the defaults. */
export function reactCode(name: string, state: EditorState): string {
  const props = [`icon={${name}}`];
  if (state.enclosure) props.push(`enclosure="${state.enclosure}"`);
  if (state.fill) props.push("fill");
  if (state.strokeWidth !== undefined) {
    props.push(`strokeWidth={${state.strokeWidth}}`);
  } else if (state.weight !== DEFAULT_STATE.weight) {
    props.push(`weight="${state.weight}"`);
  }
  if (state.scale !== DEFAULT_STATE.scale) props.push(`scale="${state.scale}"`);
  if (state.mode !== DEFAULT_STATE.mode) props.push(`mode="${state.mode}"`);
  if (state.strokes !== DEFAULT_STATE.strokes)
    props.push(`strokes="${state.strokes}"`);
  if (state.absoluteStrokeWidth) props.push("absoluteStrokeWidth");
  if (state.mode === "palette") {
    props.push(`colors={${JSON.stringify(state.colors)}}`);
  } else if (state.color) {
    props.push(`color="${state.color}"`);
  }
  if (state.size !== 24) props.push(`size={${state.size}}`);
  if (state.effect) props.push(`effect="${state.effect}"`);

  const tag =
    props.join(" ").length > 50
      ? `<MorphIcon\n  ${props.join("\n  ")}\n/>`
      : `<MorphIcon ${props.join(" ")} />`;
  return `import { ${name} } from "morphicons/icons";\nimport { MorphIcon } from "morphicons/react";\n\n${tag}`;
}
