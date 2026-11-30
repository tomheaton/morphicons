import { useId } from "react";

/** Preset colours, after the system colours most apps already use. */
const PRESETS = [
  { name: "Blue", value: "#0a84ff" },
  { name: "Green", value: "#30d158" },
  { name: "Orange", value: "#ff9f0a" },
  { name: "Red", value: "#ff453a" },
  { name: "Purple", value: "#bf5af2" },
  { name: "Pink", value: "#ff375f" },
  { name: "Grey", value: "#8e8e93" },
];

const swatchClass =
  "relative size-7 shrink-0 cursor-pointer rounded-full ring-offset-2 ring-offset-fd-card transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring data-[on]:ring-2 data-[on]:ring-fd-foreground";

/**
 * A row of round swatches: the text colour (when `allowText`), presets, and a custom colour that opens the system picker.
 * An empty `value` means the text colour.
 */
export function ColourPicker({
  label,
  value,
  onChange,
  allowText = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowText?: boolean;
}) {
  const id = useId();
  const custom =
    value !== "" && !PRESETS.some((preset) => preset.value === value);

  return (
    <fieldset className="flex flex-wrap items-center gap-2.5 p-1">
      <legend className="sr-only">{label}</legend>
      {allowText && (
        <button
          type="button"
          aria-pressed={value === ""}
          aria-label="Text colour"
          title="Text colour"
          data-on={value === "" || undefined}
          onClick={() => onChange("")}
          className={`${swatchClass} overflow-hidden border bg-fd-foreground`}
        >
          {/* Half light, half dark: it follows the page. */}
          <span className="absolute inset-0 bg-fd-background [clip-path:polygon(0_0,100%_0,0_100%)]" />
        </button>
      )}
      {PRESETS.map((preset) => (
        <button
          key={preset.value}
          type="button"
          aria-pressed={value === preset.value}
          aria-label={preset.name}
          title={preset.name}
          data-on={value === preset.value || undefined}
          onClick={() => onChange(preset.value)}
          className={swatchClass}
          style={{ background: preset.value }}
        />
      ))}
      <label
        htmlFor={id}
        title="Custom colour"
        data-on={custom || undefined}
        className={`${swatchClass} focus-within:ring-2 focus-within:ring-fd-ring`}
        style={{
          background: custom
            ? value
            : "conic-gradient(#ff453a, #ff9f0a, #ffd60a, #30d158, #0a84ff, #bf5af2, #ff453a)",
        }}
      >
        <input
          id={id}
          type="color"
          value={custom ? value : "#0a84ff"}
          aria-label={`${label}: custom colour`}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </fieldset>
  );
}
