// Service line category normalizer (requirement 7, design section 7.1).
// Any value not in the table below, including a missing or blank value, is unknown, never non-lead.

export type Category = 'lead' | 'galvanized requiring replacement' | 'unknown' | 'non-lead' | 'no service';

/** The five categories, most serious first (01:6.7). */
export const SEVERITY: readonly Category[] = Object.freeze([
  'lead',
  'galvanized requiring replacement',
  'unknown',
  'non-lead',
  'no service',
] as const);

/**
 * Keeps the ASCII letters A to Z only, in lower case (01:7.2). Letters are picked before lower-casing,
 * so no other script's case mapping can turn into a to z.
 */
export function letterFold(s: string): string {
  return s.replace(/[^A-Za-z]/g, '').toLowerCase();
}

/** The table of 01:7.3, keyed by letter-folded value. The canonical labels fold into it too (P01.4). */
const BY_FOLD: ReadonlyMap<string, Category> = new Map<string, Category>([
  ['lead', 'lead'],
  ['leads', 'lead'],
  ['gslrr', 'galvanized requiring replacement'],
  ['grr', 'galvanized requiring replacement'],
  ['galvanizedrequiringreplacement', 'galvanized requiring replacement'],
  ['unknown', 'unknown'],
  ['unknownsl', 'unknown'],
  ['unknownleadstatusunknown', 'unknown'],
  ['nonlead', 'non-lead'],
  ['copper', 'non-lead'],
  ['plastic', 'non-lead'],
  ['noservice', 'no service'],
  ['noserv', 'no service'],
  ['ns', 'no service'],
]);
Object.freeze(BY_FOLD);

/** Maps a recorded `sl_category` to one of the five categories (01:7.1, 01:7.3, 01:7.4). */
export function normalizeCategory(raw: string | null | undefined): Category {
  if (typeof raw !== 'string') return 'unknown';
  return BY_FOLD.get(letterFold(raw)) ?? 'unknown';
}
