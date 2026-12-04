// The staged reveal (spec 06 requirement 5, design section 4): status rows and the live region's steps. Pure.
import { CHECKED_ORDER, formatCount, type ProgressEvent, type ProgressSource, type ProgressState, type RecordBundle } from '@what-haunts/records';

export type RowState = 'waiting' | 'reading' | Exclude<ProgressState, 'asking'>;

export interface StatusRow {
  source: ProgressSource;
  state: RowState;
  /** The plain reason, for a failed, timed-out or skipped source. */
  message: string | null;
}

export interface Reveal {
  rows: StatusRow[];
  /** The bundle built from the sources that have answered so far. */
  partial: RecordBundle | null;
  /** What the live region has said, in order, each line once (06:5.5). */
  said: string[];
}

export const LOOKUP_START = 'Reading the public records. This takes up to ten seconds.';
export const SAMPLE_START = 'Opening the sample.';

/** The name of each source in a status row and in the live region. */
export const SOURCE_NAMES: Readonly<Record<ProgressSource, string>> = {
  flood: 'The FEMA flood map',
  nri: 'The FEMA National Risk Index',
  disasters: 'The FEMA disaster declarations list',
  nylsl: 'The New York lead service line inventory',
  water: 'The EPA water system map',
  nearby: 'The count of service lines within 250 meters of this address',
  radon: 'The EPA radon zone map',
  claims: 'The FEMA flood insurance claims list',
};

export const ROW_WORDS: Readonly<Record<RowState, string>> = {
  waiting: 'Waiting',
  reading: 'Reading',
  answered: 'Answered',
  failed: 'Did not answer',
  'timed-out': 'Did not answer in time',
  skipped: 'Not read',
};

/** The label of the retry button for one source (06:5.2, 06:8.2). */
export function retryLabel(source: ProgressSource): string {
  return `Ask ${SOURCE_NAMES[source].replace(/^The /, 'the ')} again`;
}

/** The seven sources of spec 01, waiting. Source 9 gets a row when it is asked. */
export function startRows(): StatusRow[] {
  return CHECKED_ORDER.filter((s) => s !== 'nearby').map((source) => ({ source, state: 'waiting', message: null }));
}

export function startReveal(label: string): Reveal {
  return { rows: startRows(), partial: null, said: [label] };
}

/** Adds a line to what the live region has said, unless it was said already (06:5.5). */
export function say(said: readonly string[], line: string | null): string[] {
  return line === null || said.includes(line) ? [...said] : [...said, line];
}

/** The live region's line for an event: a source answered or failed. Asking and skipped say nothing. */
export function lineFor(e: ProgressEvent): string | null {
  if (e.state === 'answered') return `${SOURCE_NAMES[e.source]} answered.`;
  if (e.state === 'failed' || e.state === 'timed-out') return e.message ?? `${SOURCE_NAMES[e.source]} did not answer.`;
  return null;
}

export function applyRow(rows: readonly StatusRow[], e: ProgressEvent): StatusRow[] {
  const state: RowState = e.state === 'asking' ? 'reading' : e.state;
  const row: StatusRow = { source: e.source, state, message: e.message ?? null };
  const at = rows.findIndex((r) => r.source === e.source);
  // Source 9 is a row only when a covered layer is read (06:2.1).
  if (e.source === 'nearby' && state === 'skipped') return rows.filter((r) => r.source !== 'nearby');
  if (at >= 0) {
    // A final row never goes back to reading.
    if (rows[at]!.state !== 'waiting' && rows[at]!.state !== 'reading' && state === 'reading') return [...rows];
    return rows.map((r, i) => (i === at ? row : r));
  }
  const out = [...rows, row];
  return out.sort((a, b) => CHECKED_ORDER.indexOf(a.source) - CHECKED_ORDER.indexOf(b.source));
}

export function applyEvent(rv: Reveal, e: ProgressEvent): Reveal {
  return { rows: applyRow(rv.rows, e), partial: e.partial ?? rv.partial, said: say(rv.said, lineFor(e)) };
}

/** 06:5.5: the last step of a lookup. */
export function completeLine(b: RecordBundle): string {
  const g = b.findings.length;
  // 06:6.1: the disaster declarations are counted in the attic, never called quiet.
  const q = b.quietRooms.filter((r) => r.kind !== 'disaster-history').length;
  const attic = b.quietRooms.find((r) => r.kind === 'disaster-history');
  const failed = b.checked.filter((c) => c.result === 'failed').length;
  const ghosts = `${g} ${g === 1 ? 'ghost' : 'ghosts'}`;
  const quiet = `${q} quiet ${q === 1 ? 'room' : 'rooms'}`;
  let base = `The house is complete, with ${ghosts} and ${quiet}.`;
  if (attic) {
    const n = typeof attic.record.count === 'number' ? attic.record.count : 0;
    const count = `${attic.partial ? 'at least ' : ''}${formatCount(n)}`;
    base = `The house is complete, with ${ghosts}, ${quiet} and ${n === 0 ? 'no' : count} ${n === 1 && !attic.partial ? 'disaster declaration' : 'disaster declarations'} counted in the attic.`;
  }
  return failed === 0 ? base : `${base} ${failed} ${failed === 1 ? 'source' : 'sources'} did not answer.`;
}

export function finishReveal(rv: Reveal, b: RecordBundle): Reveal {
  return { ...rv, partial: b, said: say(rv.said, completeLine(b)) };
}

/** After a lookup, only the sources that failed keep a row, with their retry button (06:5.2, 06:8.2). */
export function failedRows(b: RecordBundle): StatusRow[] {
  return b.checked.filter((c) => c.result === 'failed').map((c) => ({ source: c.source, state: 'failed', message: c.line }));
}

export const canRetry = (r: StatusRow): boolean => r.state === 'failed' || r.state === 'timed-out';
