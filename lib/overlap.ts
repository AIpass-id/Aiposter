import type { PosterSize } from "@/data/sizes";

/** A box that turns around its middle, or around cx, cy. */
type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
  cx?: number;
  cy?: number;
  round?: boolean;
  /** A ribbon has tails outside its box. Text may not be on them. */
  tail?: number;
};

/** What the kit placed. lib/kit.ts puts its number in the SVG as data-mark. */
export type Placed =
  | { kind: "text"; value: string; rows: Box[] }
  | (Box & { kind: string; value?: undefined });

const short = (value: string) => String(value).slice(0, 100);

const range = ({ x, y, w, h }: Box) =>
  `x ${Math.round(x)} to ${Math.round(x + w)}, y ${Math.round(y)} to ${Math.round(y + h)}`;

function turn([x, y]: number[], box: Box, direction: 1 | -1) {
  if (!box.rotate) return [x, y];
  const cx = box.cx ?? box.x + box.w / 2;
  const cy = box.cy ?? box.y + box.h / 2;
  const angle = (direction * box.rotate * Math.PI) / 180;
  const [dx, dy] = [x - cx, y - cy];
  return [
    cx + dx * Math.cos(angle) - dy * Math.sin(angle),
    cy + dx * Math.sin(angle) + dy * Math.cos(angle),
  ];
}

/** Points spread over the box, as they are on the poster. */
function pointsOf(box: Box) {
  const [columns, lines] = [24, 6];
  return Array.from({ length: columns * lines }, (_, i) =>
    turn(
      [
        box.x + (box.w * ((i % columns) + 0.5)) / columns,
        box.y + (box.h * (Math.floor(i / columns) + 0.5)) / lines,
      ],
      box,
      1,
    ),
  );
}

/** Which part of the points is in the box, from 0 to 1. */
function share(points: number[][], box: Box, tail = 0) {
  const inside = points.filter((point) => {
    const [x, y] = turn(point, box, -1);
    const dx = (x - box.x - box.w / 2) / (box.w / 2 + tail);
    const dy = (y - box.y - box.h / 2) / (box.h / 2);
    return box.round ? Math.hypot(dx, dy) <= 1 : Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
  });
  return inside.length / points.length;
}

/**
 * The marks in the order they are drawn. What Claude moved with its own
 * transform isn't where the kit put it, so that can't be measured.
 */
function readOrder(svg: string) {
  const order: number[] = [];
  const moved: boolean[] = [];
  for (const [tag, attributes = ""] of svg.matchAll(/<g\b([^>]*)>|<\/g>/g)) {
    if (tag === "</g>") {
      moved.pop();
      continue;
    }
    if (tag.endsWith("/>")) continue;
    const mark = attributes.match(/data-mark="(\d+)"/);
    const inMoved = moved.at(-1) ?? false;
    if (mark && !inMoved) order.push(Number(mark[1]));
    // The kit turns its own parts inside their mark, and nothing is placed there.
    moved.push(inMoved || /\btransform\s*=/.test(attributes));
  }
  return order;
}

/** Lines of text that are measured, and mistakes that Claude hears about. */
const [maxRows, maxProblems] = [150, 20];

/** Closer than this looks like a mistake. */
const minGap = 14;
/** Between two texts, and between a text and the edge of its card. */
const [textGap, cardEdge] = [20, 30];
/** How much of the safe height may be without content. */
const [maxEnd, maxMiddle] = [0.12, 0.28];

/**
 * Large empty parts above, between or below everything on the poster. Not when
 * Claude moved a part itself: then it isn't known where that is.
 */
export function findEmpty(svg: string, placed: Placed[], { safe }: PosterSize, logo: Box | null) {
  const marks = readOrder(svg);
  if (marks.length === 0 || marks.length !== svg.split('data-mark="').length - 1) return [];
  const spans = marks
    .slice(0, 100)
    .flatMap((mark) => placed[mark] ?? [])
    .flatMap((part) => ("rows" in part ? part.rows.slice(0, 20) : [part]))
    .concat(logo ?? [])
    .map(({ y, h }) => [Math.max(y, safe.top), Math.min(y + h, safe.bottom)])
    .filter(([top, bottom]) => bottom > top)
    .sort((a, b) => a[0] - b[0]);

  const height = safe.bottom - safe.top;
  const problems: string[] = [];
  let end = safe.top;
  for (const [top, bottom] of [...spans, [safe.bottom, safe.bottom]]) {
    const isEnd = end === safe.top || top === safe.bottom;
    if (top - end > height * (isEnd ? maxEnd : maxMiddle)) {
      problems.push(
        `There is no text or photo from y ${Math.round(end)} to ${Math.round(top)}. Make the product or the texts larger, or spread them, so the whole safe area is used.`,
      );
    }
    end = Math.max(end, bottom);
  }
  return problems;
}

/** Texts and photos that are covered or too tight, or outside the safe area. */
export function findOverlaps(
  svg: string,
  placed: Placed[],
  { safe }: PosterSize,
  logo: Box | null,
) {
  const problems: string[] = [];
  let rows = 0;
  const parts = readOrder(svg)
    .slice(0, 100)
    .flatMap((mark) => placed[mark] ?? [])
    .filter((part) => !("rows" in part) || (rows += part.rows.length) <= maxRows);
  if (logo) parts.push({ kind: "customer's logo", ...logo });

  parts.forEach((part, at) => {
    if (part.kind === "photo" && !("rows" in part)) {
      const seen = pointsOf(part).filter((point) => share([point], part) === 1);
      const over = parts.find(
        (other, otherAt) =>
          otherAt > at && other.kind === "card" && !("rows" in other) && share(seen, other) > 0.03,
      );
      if (over && !("rows" in over)) {
        problems.push(`The card (${range(over)}) covers a part of the photo (${range(part)}). Move or resize them, so the whole photo is visible.`);
      }
      return;
    }
    if (part.kind !== "text" || !("rows" in part)) return;
    const points = part.rows.flatMap(pointsOf);
    if (points.length === 0) return;
    const [xs, ys] = [0, 1].map((n) => points.map((p) => p[n]));
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    const name = `The text "${short(part.value)}" (${range({ x: left, y: top, w: right - left, h: bottom - top })})`;

    if (
      left < safe.left - 8 ||
      right > safe.right + 8 ||
      top < safe.top - 8 ||
      bottom > safe.bottom + 8
    ) {
      problems.push(`${name} is partly outside the safe area.`);
    }
    // What the text stands on, such as a price badge, may cover other things.
    const base = parts.findLastIndex(
      (other, otherAt) =>
        otherAt < at && !("rows" in other) && share(points, other) >= 0.95,
    );
    parts.forEach((other, otherAt) => {
      if (other === part) return;
      if ("rows" in other) {
        const touches = other.rows.some((row) => share(points, row) > 0.02);
        if (otherAt > at && touches) {
          problems.push(`${name} overlaps the text "${short(other.value)}".`);
        } else if (otherAt > at && [part, other].every((p) => p.rows.every((row) => !row.rotate))) {
          const tight = other.rows.some((row) => {
            const beside = Math.min(right, row.x + row.w) - Math.max(left, row.x);
            const gap = Math.max(row.y - bottom, top - row.y - row.h);
            return beside > 0 && gap >= 0 && gap < textGap;
          });
          if (tight) {
            problems.push(`${name} is too close to the text "${short(other.value)}". Leave 28 or more between them.`);
          }
        }
        return;
      }
      if (otherAt <= base) return;
      if (share(points, other, other.tail) <= 0.03) {
        const gap = Math.max(
          other.x - right,
          left - other.x - other.w,
          other.y - bottom,
          top - other.y - other.h,
        );
        if (gap < minGap && !other.rotate && !other.round) {
          problems.push(`${name} almost touches the ${other.kind} (${range(other)}). Leave 30 or more between them.`);
        }
        return;
      }
      const where = `the ${other.kind} (${range(other)})`;
      if (share(points, other) < 0.95) {
        problems.push(`${name} is only partly on ${where}. Put it completely on it or completely beside it.`);
      } else if (otherAt > at) {
        problems.push(`${name} is hidden behind ${where}.`);
      } else if (
        other.kind === "card" &&
        Math.min(left - other.x, other.x + other.w - right, top - other.y, other.y + other.h - bottom) < cardEdge
      ) {
        problems.push(`${name} is too close to the edge of ${where}. Leave 45 or more on every side.`);
      }
    });
  });
  return problems.slice(0, maxProblems);
}
