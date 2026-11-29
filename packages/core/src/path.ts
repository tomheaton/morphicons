/**
 * An SVG path command with absolute coordinates.
 * `type` is always the uppercase command letter.
 */
export interface PathSegment {
  type: "M" | "L" | "H" | "V" | "C" | "S" | "Q" | "T" | "A" | "Z";
  values: number[];
}

/** A uniform scale followed by a translation. */
export interface PathTransform {
  scale?: number;
  x?: number;
  y?: number;
}

const PARAMETER_COUNT: Record<PathSegment["type"], number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const SEPARATOR = /[\s,]*/y;
const COMMAND = /[MLHVCSQTAZ]/i;

/**
 * Parses SVG path data into segments with absolute coordinates.
 * Handles the compact forms icon optimisers emit, such as `a.5.5 0 0 1 .5.5`, packed arc flags and implicit repeated commands.
 * Throws a `SyntaxError` on malformed data.
 */
export function parsePath(d: string): PathSegment[] {
  const segments: PathSegment[] = [];
  let index = 0;
  let command = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;

  const skipSeparators = (): void => {
    SEPARATOR.lastIndex = index;
    SEPARATOR.exec(d);
    index = SEPARATOR.lastIndex;
  };

  const readNumber = (): number => {
    skipSeparators();
    NUMBER.lastIndex = index;
    const match = NUMBER.exec(d);
    if (!match) {
      throw new SyntaxError(`Expected a number at index ${index} of path data`);
    }
    index = NUMBER.lastIndex;
    return Number(match[0]);
  };

  const readFlag = (): number => {
    skipSeparators();
    const flag = d.charAt(index);
    if (flag !== "0" && flag !== "1") {
      throw new SyntaxError(
        `Expected an arc flag at index ${index} of path data`,
      );
    }
    index++;
    return flag === "1" ? 1 : 0;
  };

  while (true) {
    skipSeparators();
    if (index >= d.length) {
      break;
    }

    const char = d.charAt(index);
    if (COMMAND.test(char)) {
      command = char;
      index++;
    } else if (command === "") {
      throw new SyntaxError(
        `Expected a command at index ${index} of path data`,
      );
    }

    const type = command.toUpperCase() as PathSegment["type"];
    const relative = command !== type;
    const values: number[] = [];
    for (let i = 0; i < PARAMETER_COUNT[type]; i++) {
      values.push(
        type === "A" && (i === 3 || i === 4) ? readFlag() : readNumber(),
      );
    }

    const offsetX = relative ? x : 0;
    const offsetY = relative ? y : 0;

    switch (type) {
      case "Z":
        x = startX;
        y = startY;
        // Numbers may not follow Z without a new command.
        command = "";
        break;
      case "H":
        values[0] = (values[0] ?? 0) + offsetX;
        x = values[0];
        break;
      case "V":
        values[0] = (values[0] ?? 0) + offsetY;
        y = values[0];
        break;
      case "A":
        values[5] = (values[5] ?? 0) + offsetX;
        values[6] = (values[6] ?? 0) + offsetY;
        x = values[5];
        y = values[6];
        break;
      default:
        for (let i = 0; i < values.length; i += 2) {
          values[i] = (values[i] ?? 0) + offsetX;
          values[i + 1] = (values[i + 1] ?? 0) + offsetY;
        }
        x = values[values.length - 2] ?? x;
        y = values[values.length - 1] ?? y;
    }

    if (type === "M") {
      startX = x;
      startY = y;
      // Extra coordinate pairs after a moveto are implicit linetos.
      command = relative ? "l" : "L";
    }

    segments.push({ type, values });
  }

  return segments;
}

/** Applies a uniform scale, then a translation, to absolute path segments. */
export function transformPath(
  segments: PathSegment[],
  { scale = 1, x = 0, y = 0 }: PathTransform,
): PathSegment[] {
  return segments.map(({ type, values }) => {
    switch (type) {
      case "H":
        return { type, values: values.map((value) => value * scale + x) };
      case "V":
        return { type, values: values.map((value) => value * scale + y) };
      case "A": {
        const [
          rx = 0,
          ry = 0,
          rotation = 0,
          large = 0,
          sweep = 0,
          endX = 0,
          endY = 0,
        ] = values;
        return {
          type,
          values: [
            rx * scale,
            ry * scale,
            rotation,
            large,
            sweep,
            endX * scale + x,
            endY * scale + y,
          ],
        };
      }
      default:
        return {
          type,
          values: values.map(
            (value, i) => value * scale + (i % 2 === 0 ? x : y),
          ),
        };
    }
  });
}

const formatNumber = (value: number): string =>
  String(Number(value.toFixed(3)));

/** Serialises path segments back into path data, rounding to three decimal places. */
export function serializePath(segments: PathSegment[]): string {
  return segments
    .map(({ type, values }) => type + values.map(formatNumber).join(" "))
    .join("");
}
