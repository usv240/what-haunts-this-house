'use client';
// The drawn house, its ghosts and its quiet rooms (spec 02 requirement 3, design section 5).
import React from 'react';
import type { ProgressSource } from '@what-haunts/records';
import { floodChip } from './explain.ts';
import { GhostForm } from './Ghost.tsx';
import { retryLabel } from './progress.ts';
import { tallyFrame, tallyMarks } from './tally.ts';
import { HAZARD_ROOM, ROOM_LABELS, type Room, ROOMS } from './rooms.ts';
import type { CountedView, GhostView, QuietView, ViewModel } from './view.ts';

const ROW_Y: Readonly<Record<Room, number>> = { roof: 19, attic: 27, walls: 42, ground: 62, basement: 84, yard: 70 };

/** The most ghosts a room can hold: its hazards by 02:3.2, plus the flood zone, service line and radon. */
export const ROOM_ROW_MAX: Readonly<Record<Room, number>> = Object.fromEntries(
  ROOMS.map((r) => [
    r,
    Object.values(HAZARD_ROOM).filter((x) => x === r).length + (r === 'ground' ? 1 : 0) + (r === 'basement' ? 2 : 0),
  ]),
) as Record<Room, number>;

/**
 * Where each room's number sits on the drawing, in viewBox units (400 by 560). Each spot is clear of
 * every ghost position from 360 px wide up (P02.6), so no label is drawn over a ghost.
 */
export const MARKER_AT: Readonly<Record<Room, { x: number; y: number }>> = {
  roof: { x: 88, y: 160 },
  attic: { x: 124, y: 160 },
  walls: { x: 200, y: 289 },
  ground: { x: 90, y: 401 },
  basement: { x: 200, y: 526 },
  yard: { x: 372, y: 505 },
};
export const MARKER_R = 12;

const filled = (it: ViewModel['byRoom'][Room]): boolean => it.ghosts.length + it.quiet.length + it.counted.length + it.notes.length > 0;

/** The number of each room that holds a ghost, a quiet room, a count or a note, in ROOMS order from 1. */
export function roomNumbers(vm: Pick<ViewModel, 'byRoom'>): Partial<Record<Room, number>> {
  const out: Partial<Record<Room, number>> = {};
  let n = 0;
  for (const r of ROOMS) if (filled(vm.byRoom[r])) out[r] = ++n;
  return out;
}

/** A ghost button's box in viewBox units at a given page width. The house is min(width - 32, 520) px wide. */
export function ghostBox(pos: { left: number; top: number }, pageWidth: number): { x0: number; x1: number; y0: number; y1: number } {
  const scale = Math.min(pageWidth - 32, 520) / 400;
  const [cx, cy, hw, hh] = [pos.left * 4, pos.top * 5.6, 30 / scale, 33 / scale];
  return { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
}

/** Where a ghost button sits over the drawing, in percent of the box. */
export function ghostPosition(g: Pick<GhostView, 'room' | 'slot' | 'of'>): { left: number; top: number } {
  if (g.room === 'yard') {
    const side = g.slot % 2 === 0 ? 8 : 92;
    return { left: side, top: ROW_Y.yard - Math.floor(g.slot / 2) * 13 };
  }
  const span = g.room === 'roof' ? 44 : 56;
  const left = g.of === 1 ? 50 : 50 - span / 2 + (span * g.slot) / (g.of - 1);
  return { left, top: ROW_Y[g.room] };
}

/** ids: a prefix for the gradient ids, so two drawings on one page never share an id. */
function Drawing({ vm, ids = '' }: { vm: ViewModel; ids?: string }): React.JSX.Element {
  const lit = (r: Room): string => (filled(vm.byRoom[r]) && vm.byRoom[r].ghosts.length === 0 ? 'room lit' : 'room');
  const marks = tallyMarks(vm.declarations);
  const frame = tallyFrame(marks);
  const nums = roomNumbers(vm);
  return (
    <svg className="house-svg" viewBox="0 0 400 560" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${ids}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sky-top" />
          <stop offset="1" className="sky-bottom" />
        </linearGradient>
        <radialGradient id={`${ids}lamp`} cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" className="lamp-core" />
          <stop offset="1" className="lamp-edge" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="400" height="430" fill={`url(#${ids}sky)`} />
      <circle className="moon" cx="340" cy="52" r="22" />
      <rect className="earth" x="0" y="430" width="400" height="130" />
      {/* Roof and chimney. */}
      <rect className="wall" x="262" y="62" width="26" height="60" />
      <path className={lit('roof')} d="M44 172 L200 52 L356 172 Z" />
      <path className="eave" d="M36 176 L200 46 L364 176" />
      {/* Attic: the door frame, with one tally mark per distinct disaster declaration, in fives, drawn still (06:6.1). */}
      <path className={lit('attic')} d="M110 168 L200 98 L290 168 Z" />
      <rect className="frame" x={frame.x} y={frame.y} width={frame.width} height={frame.height} />
      {marks.map((m, i) => (
        <line key={i} className={m.cross ? 'mark cross' : 'mark'} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} />
      ))}
      {/* Upper floor with two shuttered windows. */}
      <rect className={lit('walls')} x="60" y="172" width="280" height="130" />
      <rect className="window" x="96" y="200" width="56" height="60" />
      <rect className="shutter" x="84" y="200" width="12" height="60" />
      <rect className="shutter" x="152" y="200" width="12" height="60" />
      <rect className="window" x="248" y="200" width="56" height="60" />
      <rect className="shutter" x="236" y="200" width="12" height="60" />
      <rect className="shutter" x="304" y="200" width="12" height="60" />
      {/* Ground floor with the door and the floorboards. */}
      <rect className={lit('ground')} x="60" y="302" width="280" height="128" />
      <rect className="door" x="178" y="340" width="44" height="90" rx="3" />
      <path className="boards" d="M60 424 H340 M60 416 H340" />
      {/* Basement: the service line comes in from the street to the sink; the cellar floor. */}
      <rect className={lit('basement')} x="72" y="436" width="256" height="104" />
      <path className="pipe-line" d="M0 470 H130 V420" />
      <rect className="sink" x="112" y="398" width="40" height="10" rx="2" />
      <path className="cellar-floor" d="M72 536 H328" />
      <text className="street-label" x="6" y="446">
        <tspan x="6">street</tspan>
        <tspan x="6" dy="17">main</tspan>
      </text>
      {/* Yard. */}
      <path className="grass" d="M0 430 Q20 422 40 430 T80 430 M320 430 Q340 422 360 430 T400 430" />
      {/* One number per room with an item; the room card under the drawing carries the same number. */}
      {ROOMS.map((r) =>
        nums[r] ? (
          <g key={r} className="marker" data-room={r}>
            <circle cx={MARKER_AT[r].x} cy={MARKER_AT[r].y} r={MARKER_R} />
            <text x={MARKER_AT[r].x} y={MARKER_AT[r].y} textAnchor="middle" dominantBaseline="central">
              {nums[r]}
            </text>
          </g>
        ) : null,
      )}
    </svg>
  );
}

const EMPTY: ViewModel = {
  ghosts: [],
  quiet: [],
  counted: [],
  byRoom: Object.fromEntries(ROOMS.map((r) => [r, { ghosts: [], quiet: [], counted: [], notes: [] }])) as unknown as ViewModel['byRoom'],
  checked: [],
  messages: [],
  floodInsurance: null,
  quietHouse: null,
  disasterYears: [],
  declarations: 0,
};

/** 06:4.1: the empty, unlit house on the first screen, before any lookup. No ghosts, no room numbers, dark windows. */
export function EmptyHouse({ line }: { line: string }): React.JSX.Element {
  return (
    <figure className="first-house">
      <div className="first-house-drawing">
        <Drawing vm={EMPTY} ids="empty-" />
      </div>
      <figcaption className="house-line">{line}</figcaption>
    </figure>
  );
}

export function House({
  vm,
  onOpen,
  onRetry,
  retrying = null,
  basementExtra = null,
}: {
  vm: ViewModel;
  /** 06:9.1: the Pipe Test, at the end of the basement card. */
  basementExtra?: React.ReactNode;
  onOpen: (key: string) => void;
  /** 06:8.2: asks one failed source again. Absent: no retry button. */
  onRetry?: (source: ProgressSource) => void;
  retrying?: ProgressSource | null;
}): React.JSX.Element {
  const nums = roomNumbers(vm);
  return (
    <div className="house-wrap">
      <div className="house" role="group" aria-label="The house. Each ghost is a record rated high. Press a ghost to see its record. The numbers on the drawing match the numbered room cards.">
        <Drawing vm={vm} />
        {vm.ghosts.map((g, i) => {
          const pos = ghostPosition(g);
          // 06:5.3: each ghost enters once, 60 ms after the one before it. Keyed by its record, so it never enters twice.
          const style = { left: `${pos.left}%`, top: `${pos.top}%`, '--i': i } as React.CSSProperties;
          return (
            <button
              key={g.item.id}
              type="button"
              className={`ghost enter ${g.motion}`}
              style={style}
              aria-label={`${g.name}. ${g.item.line}`}
              onClick={() => onOpen(g.key)}
            >
              <GhostForm motion={g.motion} />
            </button>
          );
        })}
      </div>
      <ul className="rooms" aria-label="Rooms of the house">
        {ROOMS.map((r) => {
          const { ghosts, quiet, counted, notes } = vm.byRoom[r];
          if (!filled(vm.byRoom[r])) return null;
          return (
            <li key={r} className={ghosts.length ? 'room-card haunted' : quiet.length ? 'room-card quiet' : 'room-card counted'}>
              <h3>
                <span className="room-num" aria-hidden="true">
                  {nums[r]}
                </span>
                {ROOM_LABELS[r]}
              </h3>
              {ghosts.length ? (
                <ul className="chips ghost-chips">
                  {ghosts.map((g) => (
                    <li key={g.key}>
                      <button type="button" className="chip chip-ghost" onClick={() => onOpen(g.key)}>
                        {g.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {quiet.length ? (
                <ul className="chips">
                  {quiet.map((q) => (
                    <li key={q.key}>
                      <QuietLamp q={q} onOpen={onOpen} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {counted.length ? (
                <ul className="chips">
                  {counted.map((c) => (
                    <li key={c.key}>
                      <CountChip c={c} onOpen={onOpen} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {quiet.map((q) => (q.note ? <FloodNoteText key={`n${q.key}`} note={q.note} /> : null))}
              {notes.map((n) => (
                <div key={n.key} className={n.className ? `room-note ${n.className}` : 'room-note'}>
                  {n.lines.map((l, i) => (
                    <p key={i}>{l}</p>
                  ))}
                  <p>
                    {n.lead ?? 'Sources:'}{' '}
                    {n.links.map((k, i) => (
                      <React.Fragment key={k.href}>
                        {i > 0 ? ', ' : null}
                        <a href={k.href} target="_blank" rel="noopener noreferrer">
                          {k.label}
                        </a>
                      </React.Fragment>
                    ))}
                    .
                  </p>
                  {n.retry && onRetry ? (
                    <button type="button" className="btn retry" disabled={retrying === n.retry} onClick={() => onRetry(n.retry!)}>
                      {retryLabel(n.retry)}
                    </button>
                  ) : null}
                </div>
              ))}
              {r === 'basement' ? basementExtra : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Why a quiet flood zone room is quiet, with the other flood records in their own words (02:3.10). */
export function FloodNoteText({ note }: { note: NonNullable<QuietView['note']> }): React.JSX.Element {
  return (
    <div className="room-note">
      <p>{note.why}</p>
      <ul>
        {note.others.map((o, i) => (
          <li key={i}>{o}</li>
        ))}
      </ul>
    </div>
  );
}

function QuietLamp({ q, onOpen }: { q: QuietView; onOpen: (key: string) => void }): React.JSX.Element {
  const zone = floodChip(q.item);
  const rating = typeof q.item.record.rating === 'string' && q.item.kind === 'hazard' ? `: ${q.item.record.rating}` : zone ? `: ${zone}` : ': quiet';
  return (
    <button type="button" className="chip chip-quiet" onClick={() => onOpen(q.key)}>
      <span className="lamp" aria-hidden="true" />
      {q.name}
      {rating}
    </button>
  );
}

/** 06:6.1: the attic count. A tally sign, not a lamp: the declarations are counted, never called quiet. */
function CountChip({ c, onOpen }: { c: CountedView; onOpen: (key: string) => void }): React.JSX.Element {
  return (
    <button type="button" className="chip chip-count" onClick={() => onOpen(c.key)}>
      <svg className="tally-sign" viewBox="0 0 22 14" aria-hidden="true" focusable="false">
        <path d="M3 2 V12 M7 2 V12 M11 2 V12 M15 2 V12 M1 11 L19 3" />
      </svg>
      {c.name}
    </button>
  );
}