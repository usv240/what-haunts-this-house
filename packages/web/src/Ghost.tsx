// One SVG form per ghost motion (spec 02 design section 5; design steering: the form says where the hazard enters
// the house, and its motion explains it). Decorative: the button carries the name and the record.
import React from 'react';

type Face = { y: number; dx?: number };

/** The body path, the face height and any parts drawn behind or in front of the body, for each motion. */
type Form = { body: string; face: Face; back?: React.ReactNode; front?: React.ReactNode };

/** The classic sheet: the quiet ghost, for hazards without their own form. */
const SHEET = 'M12 40 Q12 10 32 10 Q52 10 52 40 L52 60 Q47 54 42 60 Q37 54 32 60 Q27 54 22 60 Q17 54 12 60 Z';

const FORMS: Readonly<Record<string, Form>> = {
  // Lead line: a drop of a ghost hanging from the pipe under the sink, with one drop falling from it.
  'm-drip': {
    body: 'M32 10 C40 22 52 30 52 44 A20 20 0 0 1 12 44 C12 30 24 22 32 10 Z',
    face: { y: 42 },
    back: <path className="extra pipe" d="M0 6 H32 V12" />,
    front: <circle className="drop fall" cx="32" cy="68" r="2.6" />,
  },
  // Flood: a ghost rising out of water that fills the floor.
  'm-rise': {
    body: 'M14 50 Q14 12 32 12 Q50 12 50 50 Z',
    face: { y: 30 },
    front: (
      <g className="water">
        <path className="extra wave" d="M-8 48 Q0 42 8 48 T24 48 T40 48 T56 48 T72 48 V70 H-8 Z" />
        <path className="extra wave deep" d="M-8 58 Q0 53 8 58 T24 58 T40 58 T56 58 T72 58 V70 H-8 Z" />
      </g>
    ),
  },
  // Radon: a wisp with no hem, its tail still in a crack of the cellar floor, breathing up.
  'm-seep': {
    body: 'M32 8 Q50 8 50 26 Q50 40 40 46 Q33 51 37 58 Q39 64 32 67 Q35 59 28 53 Q14 44 14 26 Q14 8 32 8 Z',
    face: { y: 24 },
    back: <path className="extra floor" d="M2 68 H26 M38 68 H62" />,
    front: (
      <g className="breath">
        <circle cx="48" cy="56" r="1.8" />
        <circle cx="54" cy="46" r="1.4" />
        <circle cx="16" cy="54" r="1.6" />
      </g>
    ),
  },
  // Wildfire and ash: a ghost of smoke puffs, with embers under it.
  'm-smoke': {
    body: 'M18 54 A10 10 0 0 1 12 36 A12 12 0 0 1 24 16 A12 12 0 0 1 44 16 A12 12 0 0 1 52 36 A10 10 0 0 1 46 54 Z',
    face: { y: 34 },
    front: (
      <g className="embers">
        <circle cx="22" cy="62" r="2.2" />
        <circle cx="34" cy="66" r="2" />
        <circle cx="44" cy="61" r="1.8" />
      </g>
    ),
  },
  // Hurricane: a ghost leaning into the wind, one arm pulling a shutter.
  'm-tug': {
    body: 'M10 42 Q8 12 30 10 Q48 9 50 28 L60 26 L60 32 L50 36 L50 60 Q45 54 40 60 Q35 54 30 60 Q25 54 20 60 Q15 54 10 60 Z',
    face: { y: 28, dx: -3 },
    back: <rect className="extra shutter" x="56" y="14" width="8" height="34" rx="1" />,
    front: <path className="extra swirl" d="M30 50 Q22 50 22 44 Q22 38 30 38 Q36 38 36 44" />,
  },
  // Wind and tornado: a funnel that twists down to one point.
  'm-sway': {
    body: 'M6 12 Q32 4 58 12 Q52 24 44 32 Q40 42 36 52 Q34 60 31 68 Q30 58 26 50 Q20 38 14 28 Q8 20 6 12 Z',
    face: { y: 19 },
    front: <path className="extra bands" d="M14 30 Q32 34 46 28 M22 44 Q32 47 40 42" />,
  },
  // Earthquake and landslide: a block of a ghost split by a crack, on cracked ground.
  'm-shake': {
    body: 'M12 14 H52 V58 L46 62 L40 56 L34 64 L28 56 L22 62 L12 58 Z',
    face: { y: 30 },
    front: <path className="extra crack" d="M32 14 L28 22 L34 28 M4 68 L16 64 L24 69 L36 64 L46 69 L60 65" />,
  },
  // Hail: a storm cloud of a ghost, letting stones fall.
  'm-hail': {
    body: 'M14 40 A10 10 0 0 1 16 20 A15 15 0 0 1 44 14 A12 12 0 0 1 54 36 Q52 40 48 40 Z',
    face: { y: 28 },
    front: (
      <g className="hail">
        <circle className="stone" cx="20" cy="50" r="3" />
        <circle className="stone s2" cx="34" cy="56" r="3" />
        <circle className="stone s3" cx="46" cy="50" r="3" />
      </g>
    ),
  },
  // Lightning: a sheet with a jagged hem and a bolt at its shoulder.
  'm-flicker': {
    body: 'M12 40 Q12 10 32 10 Q52 10 52 40 L52 58 L45 50 L38 60 L32 50 L26 60 L19 50 L12 58 Z',
    face: { y: 30 },
    front: <path className="extra bolt" d="M50 0 L42 14 H48 L42 26 L56 10 H50 Z" />,
  },
};

export function GhostForm({ motion }: { motion: string }): React.JSX.Element {
  const form = FORMS[motion] ?? { body: SHEET, face: { y: 30 } };
  const x = 32 + (form.face.dx ?? 0);
  return (
    <svg className="ghost-svg" viewBox="0 0 64 70" aria-hidden="true" focusable="false" data-form={motion}>
      {form.back}
      <path className="ghost-body" d={form.body} />
      <circle className="ghost-eye" cx={x - 7} cy={form.face.y} r="3.2" />
      <circle className="ghost-eye" cx={x + 7} cy={form.face.y} r="3.2" />
      <ellipse className="ghost-mouth" cx={x} cy={form.face.y + 10} rx="3" ry="4" />
      {form.front}
    </svg>
  );
}

/** The motions that have their own drawn form. Every other motion draws the sheet. */
export const DRAWN_FORMS: readonly string[] = Object.keys(FORMS);

/** The body path drawn for a motion. */
export function formBody(motion: string): string {
  return (FORMS[motion] ?? { body: SHEET }).body;
}
