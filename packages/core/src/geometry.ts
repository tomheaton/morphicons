import { type PathSegment, parsePath } from "./path.ts";

/** A cubic Bézier: start, two control points, end. */
export type Cubic = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** One subpath as cubics, and whether it closes. */
export interface CubicContour {
  cubics: Cubic[];
  closed: boolean;
}

const line = (x0: number, y0: number, x1: number, y1: number): Cubic => [
  x0,
  y0,
  x0 + (x1 - x0) / 3,
  y0 + (y1 - y0) / 3,
  x0 + ((x1 - x0) * 2) / 3,
  y0 + ((y1 - y0) * 2) / 3,
  x1,
  y1,
];

/**
 * Converts an SVG elliptical arc to cubics, following the SVG spec's endpoint-to-centre conversion.
 * Each cubic spans at most a quarter turn.
 */
export function arcToCubics(
  x0: number,
  y0: number,
  rxIn: number,
  ryIn: number,
  rotation: number,
  large: number,
  sweep: number,
  x1: number,
  y1: number,
): Cubic[] {
  if (x0 === x1 && y0 === y1) {
    return [];
  }
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    return [line(x0, y0, x1, y1)];
  }
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x0 - x1) / 2;
  const dy = (y0 - y1) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;

  // Radii too small to reach the end point are scaled up, as the spec says.
  const lambda = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }

  const sign = large === sweep ? -1 : 1;
  const numerator = rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px;
  const denominator = rx * rx * py * py + ry * ry * px * px;
  const factor = sign * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = (factor * rx * py) / ry;
  const cyp = (-factor * ry * px) / rx;
  const cx = cos * cxp - sin * cyp + (x0 + x1) / 2;
  const cy = sin * cxp + cos * cyp + (y0 + y1) / 2;

  const angle = (ux: number, uy: number, vx: number, vy: number): number => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const theta = angle(1, 0, (px - cxp) / rx, (py - cyp) / ry);
  let delta = angle(
    (px - cxp) / rx,
    (py - cyp) / ry,
    (-px - cxp) / rx,
    (-py - cyp) / ry,
  );
  if (!sweep && delta > 0) {
    delta -= 2 * Math.PI;
  } else if (sweep && delta < 0) {
    delta += 2 * Math.PI;
  }

  const count = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2) - 1e-9));
  const step = delta / count;
  const k = (4 / 3) * Math.tan(step / 4);
  const point = (t: number): [number, number] => {
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    return [cos * ex - sin * ey + cx, sin * ex + cos * ey + cy];
  };
  const tangent = (t: number): [number, number] => {
    const ex = -rx * Math.sin(t);
    const ey = ry * Math.cos(t);
    return [cos * ex - sin * ey, sin * ex + cos * ey];
  };

  const cubics: Cubic[] = [];
  for (let i = 0; i < count; i++) {
    const a = theta + step * i;
    const b = a + step;
    const [ax, ay] = i === 0 ? [x0, y0] : point(a);
    const [bx, by] = i === count - 1 ? [x1, y1] : point(b);
    const [tax, tay] = tangent(a);
    const [tbx, tby] = tangent(b);
    cubics.push([
      ax,
      ay,
      ax + k * tax,
      ay + k * tay,
      bx - k * tbx,
      by - k * tby,
      bx,
      by,
    ]);
  }
  return cubics;
}

/** Converts parsed path segments into contours made only of cubics. */
export function toContours(segments: PathSegment[]): CubicContour[] {
  const contours: CubicContour[] = [];
  let current: CubicContour | null = null;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  // The previous segment's last control point, for S and T reflections.
  let lastCubicControl: [number, number] | null = null;
  let lastQuadControl: [number, number] | null = null;

  const push = (cubic: Cubic): void => {
    if (!current) {
      current = { cubics: [], closed: false };
      contours.push(current);
    }
    current.cubics.push(cubic);
    x = cubic[6];
    y = cubic[7];
  };

  for (const { type, values: v } of segments) {
    const n = (i: number): number => v[i] ?? 0;
    let cubicControl: [number, number] | null = null;
    let quadControl: [number, number] | null = null;
    switch (type) {
      case "M":
        current = null;
        x = startX = n(0);
        y = startY = n(1);
        break;
      case "L":
        push(line(x, y, n(0), n(1)));
        break;
      case "H":
        push(line(x, y, n(0), y));
        break;
      case "V":
        push(line(x, y, x, n(0)));
        break;
      case "C":
        push([x, y, n(0), n(1), n(2), n(3), n(4), n(5)]);
        cubicControl = [n(2), n(3)];
        break;
      case "S": {
        const [rx, ry] = lastCubicControl
          ? [2 * x - lastCubicControl[0], 2 * y - lastCubicControl[1]]
          : [x, y];
        push([x, y, rx, ry, n(0), n(1), n(2), n(3)]);
        cubicControl = [n(0), n(1)];
        break;
      }
      case "Q":
      case "T": {
        const previous: [number, number] | null = lastQuadControl;
        let qx = x;
        let qy = y;
        if (type === "Q") {
          qx = n(0);
          qy = n(1);
        } else if (previous) {
          qx = 2 * x - previous[0];
          qy = 2 * y - previous[1];
        }
        const [ex, ey] = type === "Q" ? [n(2), n(3)] : [n(0), n(1)];
        push([
          x,
          y,
          x + ((qx - x) * 2) / 3,
          y + ((qy - y) * 2) / 3,
          ex + ((qx - ex) * 2) / 3,
          ey + ((qy - ey) * 2) / 3,
          ex,
          ey,
        ]);
        quadControl = [qx, qy];
        break;
      }
      case "A":
        for (const cubic of arcToCubics(
          x,
          y,
          n(0),
          n(1),
          n(2),
          n(3),
          n(4),
          n(5),
          n(6),
        )) {
          push(cubic);
        }
        break;
      case "Z": {
        if (x !== startX || y !== startY) {
          push(line(x, y, startX, startY));
        }
        const closing = current as CubicContour | null;
        if (closing) {
          closing.closed = true;
        }
        current = null;
        x = startX;
        y = startY;
        break;
      }
    }
    lastCubicControl = cubicControl;
    lastQuadControl = quadControl;
  }
  return contours;
}

const cubicLength = (c: Cubic, steps = 24): number => {
  let length = 0;
  let px = c[0];
  let py = c[1];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const qx =
      u * u * u * c[0] +
      3 * u * u * t * c[2] +
      3 * u * t * t * c[4] +
      t * t * t * c[6];
    const qy =
      u * u * u * c[1] +
      3 * u * u * t * c[3] +
      3 * u * t * t * c[5] +
      t * t * t * c[7];
    length += Math.hypot(qx - px, qy - py);
    px = qx;
    py = qy;
  }
  return length;
};

/** The length of path data, measured by flattening it, for draw effects on targets with no `getTotalLength`. */
export function pathLength(d: string): number {
  return toContours(parsePath(d)).reduce(
    (total, contour) =>
      total +
      contour.cubics.reduce((sum, cubic) => sum + cubicLength(cubic), 0),
    0,
  );
}

/**
 * Whether every subpath in the path data closes: with Z, or by ending within `tolerance` of where it started.
 * Icon sets often end a shape on its start point without a Z.
 */
export function isClosed(d: string, tolerance = 0.6): boolean {
  const contours = toContours(parsePath(d));
  return (
    contours.length > 0 &&
    contours.every((contour) => {
      if (contour.closed) {
        return true;
      }
      const first = contour.cubics[0];
      const last = contour.cubics[contour.cubics.length - 1];
      return (
        !!first &&
        !!last &&
        Math.hypot(first[0] - last[6], first[1] - last[7]) <= tolerance
      );
    })
  );
}

const number = (attrs: Record<string, string>, name: string): number =>
  Number(attrs[name] ?? 0);

/**
 * Converts an SVG shape element to path data, so icon sets drawn with circles, rects and lines become paths.
 * Rounded rects take `rx` and `ry` as SVG does, each defaulting to the other.
 */
export function shapeToPath(
  tag: string,
  attrs: Record<string, string>,
): string {
  switch (tag) {
    case "path":
      return attrs.d ?? "";
    case "circle":
    case "ellipse": {
      const cx = number(attrs, "cx");
      const cy = number(attrs, "cy");
      const rx = tag === "circle" ? number(attrs, "r") : number(attrs, "rx");
      const ry = tag === "circle" ? number(attrs, "r") : number(attrs, "ry");
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
    }
    case "rect": {
      const x = number(attrs, "x");
      const y = number(attrs, "y");
      const w = number(attrs, "width");
      const h = number(attrs, "height");
      const rxAttr = attrs.rx ?? attrs.ry;
      const ryAttr = attrs.ry ?? attrs.rx;
      const rx = Math.min(Number(rxAttr ?? 0), w / 2);
      const ry = Math.min(Number(ryAttr ?? 0), h / 2);
      if (!rx || !ry) {
        return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
      }
      return `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`;
    }
    case "line":
      return `M${number(attrs, "x1")} ${number(attrs, "y1")}L${number(attrs, "x2")} ${number(attrs, "y2")}`;
    case "polyline":
    case "polygon": {
      const points = (attrs.points ?? "")
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const pairs: string[] = [];
      for (let i = 0; i + 1 < points.length; i += 2) {
        pairs.push(`${points[i]} ${points[i + 1]}`);
      }
      return `M${pairs.join("L")}${tag === "polygon" ? "Z" : ""}`;
    }
    default:
      throw new Error(`Unsupported shape <${tag}>`);
  }
}
