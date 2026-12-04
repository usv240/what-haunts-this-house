// The attic tally (spec 06 requirement 6.1, design section 8, P06.6). Pure.
// One mark per distinct disaster declaration, scratched on the attic door frame in groups of five:
// four upright strokes and a cross stroke over them. Drawn still.

/** Screen pixels per viewBox unit at 1440 px wide, where the house is 520 px wide on a 400 unit viewBox. */
export const TALLY_PX_AT_1440 = 520 / 400;

export interface TallyMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** The fifth mark of a group, drawn across the four before it. */
  cross: boolean;
  /** The width one mark takes on the frame, in viewBox units. */
  pitch: number;
}

export interface TallyBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// The attic gable: from (110, 168) up to (200, 98) and down to (290, 168).
const APEX_Y = 98;
const BASE_Y = 168;
const HALF_BASE = 90;
const halfWidthAt = (y: number): number => ((y - APEX_Y) * HALF_BASE) / (BASE_Y - APEX_Y);
/** The attic room number sits at (124, 160) with radius 12; the marks keep clear of it. */
const MARKER = { x1: 140, y0: 146, y1: 174 };
const EDGE = 6;
/** The lowest row's baseline and the highest a row may reach. */
const FIRST_BASE = 165;
const LOWEST_TOP = 100;
/** The space between two groups, and the step from one group to the next, in pitches. */
const GAP = 1;
const STEP = 4.2 + GAP;

interface Row {
  left: number;
  right: number;
  base: number;
  top: number;
}

function rowsFor(scale: number): Row[] {
  const height = 9 * scale;
  const step = 12 * scale;
  const rows: Row[] = [];
  for (let base = FIRST_BASE; base - height >= LOWEST_TOP; base -= step) {
    const top = base - height;
    const half = halfWidthAt(top);
    let left = 200 - half + EDGE;
    if (base > MARKER.y0 && top < MARKER.y1) left = Math.max(left, MARKER.x1);
    const right = 200 + half - EDGE;
    if (right - left > 0) rows.push({ left, right, base, top });
  }
  return rows;
}

/**
 * Marks a row holds. A group of five never breaks across two rows, so a row holds whole groups, and the
 * row where the count ends may add the strokes of one last part group.
 */
function capacity(row: Row, pitch: number): { whole: number; withPart: number } {
  const width = row.right - row.left;
  // A group spans 4.2 pitches (three gaps and the cross stroke's overhang) and the next starts one pitch later.
  const whole = Math.max(0, Math.floor((width + GAP * pitch) / (STEP * pitch)));
  const rest = width - whole * STEP * pitch;
  const singles = rest > 0 ? Math.min(4, Math.floor((rest - 0.6 * pitch) / pitch) + 1) : 0;
  return { whole: whole * 5, withPart: whole * 5 + Math.max(0, singles) };
}

/**
 * One mark per declaration, in groups of five, filling the frame from the bottom row up and from the left.
 * Up to 60 marks keep the full size, 5 units (6.5 px at 1440 px) each. A county with more marks gets a
 * smaller scale until every mark fits, so the count drawn is always the count recorded.
 */
export function tallyMarks(n: number): TallyMark[] {
  const count = Math.max(0, Math.floor(n));
  if (count === 0) return [];
  let scale = 1;
  let rows = rowsFor(scale);
  while (rows.reduce((s, r) => s + capacity(r, 5 * scale).whole, 0) < count && scale > 0.2) {
    scale *= 0.9;
    rows = rowsFor(scale);
  }
  const pitch = 5 * scale;
  const out: TallyMark[] = [];
  let left = count;
  for (const row of rows) {
    if (left === 0) break;
    const cap = capacity(row, pitch);
    const take = left <= cap.withPart ? left : cap.whole;
    for (let i = 0; i < take; i++) {
      const group = Math.floor(i / 5);
      const inGroup = i % 5;
      const x0 = row.left + 0.6 * pitch + group * STEP * pitch;
      if (inGroup < 4) {
        const x = x0 + inGroup * pitch;
        out.push({ x1: x, y1: row.top, x2: x, y2: row.base, cross: false, pitch });
      } else {
        out.push({ x1: x0 - 0.6 * pitch, y1: row.base - 1.5 * scale, x2: x0 + 3.6 * pitch, y2: row.top + 1.5 * scale, cross: true, pitch });
      }
    }
    left -= take;
  }
  return out;
}

/** The door frame drawn around the marks, or the plain frame when there are none. */
export function tallyFrame(marks: readonly TallyMark[]): TallyBox {
  if (marks.length === 0) return { x: 186, y: 122, width: 28, height: 44 };
  const xs = marks.flatMap((m) => [m.x1, m.x2]);
  const ys = marks.flatMap((m) => [m.y1, m.y2]);
  const pad = 3;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y };
}
