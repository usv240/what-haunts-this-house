// The view model: what the page draws, in order (spec 02 design section 4). Pure.
import {
  CLAIMS_PENDING,
  type Checked,
  type ClaimsFacts,
  FLOOD_INSURANCE_LINE,
  type Finding,
  type QuietRoom,
  type RecordBundle,
} from '@what-haunts/records';
import { floodFailedNote, type FloodNote, floodQuietNote, nearbyNote, raisedBy, ratingRule, type RoomNote, serviceLineNote } from './explain.ts';
import { ghostName, motionFor, quietName, type Room, roomFor, ROOMS } from './rooms.ts';
import type { PanelItem } from './SourcePanel.tsx';

export interface GhostView {
  key: string;
  item: Finding;
  name: string;
  room: Room;
  motion: string;
  /** Which record raised the ghost (02:3.9). */
  raisedBy: string;
  /** Position among the ghosts of its room, and how many share it. */
  slot: number;
  of: number;
}
export interface QuietView {
  key: string;
  item: QuietRoom;
  name: string;
  room: Room;
  /** Why a quiet flood zone room is quiet while other flood records are on file (02:3.10). */
  note: FloodNote | null;
}
export type RoomItems = { ghosts: GhostView[]; quiet: QuietView[]; notes: RoomNote[] };
export interface ViewModel {
  ghosts: GhostView[];
  quiet: QuietView[];
  byRoom: Readonly<Record<Room, RoomItems>>;
  checked: Checked[];
  messages: string[];
  floodInsurance: string | null;
  quietHouse: string | null;
  disasterYears: number[];
}

export function viewModel(b: RecordBundle): ViewModel {
  const ghosts: GhostView[] = b.findings.map((f, i) => ({ key: `g${i}:${f.id}`, item: f, name: ghostName(f), room: roomFor(f), motion: motionFor(f), raisedBy: raisedBy(f, b.place.scopeWord), slot: 0, of: 1 }));
  const quiet: QuietView[] = b.quietRooms.map((q, i) => ({ key: `q${i}:${q.id}`, item: q, name: quietName(q), room: roomFor(q), note: floodQuietNote(b, q) }));
  const byRoom = Object.fromEntries(ROOMS.map((r): [Room, RoomItems] => [r, { ghosts: [], quiet: [], notes: [] }])) as Record<Room, RoomItems>;
  const sl = serviceLineNote(b);
  if (sl) byRoom.basement.notes.push(sl);
  const floodFailed = floodFailedNote(b);
  if (floodFailed) byRoom.ground.notes.push(floodFailed);
  const near = nearbyNote(b);
  if (near) byRoom.basement.notes.push(near);
  for (const g of ghosts) byRoom[g.room].ghosts.push(g);
  for (const q of quiet) byRoom[q.room].quiet.push(q);
  for (const r of ROOMS) byRoom[r].ghosts.forEach((g, i, all) => Object.assign(g, { slot: i, of: all.length }));
  const fact = b.letterFacts.find((f) => f.kind === 'disaster-history');
  const disasterYears =
    fact && fact.kind === 'disaster-history'
      ? [...new Set(fact.declarations.map((d) => Number(d.date.slice(0, 4))).filter((y) => Number.isInteger(y) && y > 1900))].sort((a, b2) => a - b2)
      : [];
  return {
    ghosts,
    quiet,
    byRoom,
    checked: b.checked,
    messages: b.messages,
    floodInsurance: b.floodInsuranceStatement ? FLOOD_INSURANCE_LINE : null,
    quietHouse: b.quietHouseLine,
    disasterYears,
  };
}

/** The source panel for a ghost or quiet room key (02:4.2, 02:3.9, 02:3.10, 02:4.5). */
export function panelFor(vm: ViewModel, key: string, lineOf: (f: Finding) => string, sampleNote: string | null): PanelItem | null {
  const g = vm.ghosts.find((x) => x.key === key);
  if (g) return { title: g.name, item: g.item, line: lineOf(g.item), notes: [g.raisedBy, ratingRule(g.item)].filter((s): s is string => s !== null), sampleNote };
  const q = vm.quiet.find((x) => x.key === key);
  if (!q) return null;
  const notes = [...(q.note ? [q.note.why, ...q.note.others] : []), ratingRule(q.item)].filter((s): s is string => s !== null);
  return { title: `${q.name}: quiet room`, item: q.item, line: q.item.line, notes, sampleNote };
}

/** Puts the claims facts in the bundle once they arrive (02:5.5). */
export function withClaims(b: RecordBundle, claims: ClaimsFacts): RecordBundle {
  const row = (c: Checked): Checked => {
    if (c.source !== 'claims') return c;
    if (claims.state === 'answered') return { ...c, result: claims.fact ? 'answered' : 'no data', line: claims.fact?.line ?? claims.noDataLine ?? '' };
    if (claims.state === 'pending') return { ...c, result: 'pending', line: CLAIMS_PENDING };
    return { ...c, result: claims.state, line: claims.message };
  };
  const extra = claims.state === 'failed' || claims.state === 'skipped' ? [claims.message] : [];
  return { ...b, claims, checked: b.checked.map(row), messages: [...b.messages, ...extra] };
}
