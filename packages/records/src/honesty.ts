// Honesty checks shared by every template line (design section 13).
// Task 4.1: the banned words, the building phrases and value cleaning.
// Tasks 4.2 and 4.3 add numbersAndDates, recordTokens and finalizeLine.
// The patterns have no global flag, so test() keeps no state between calls.

import type { Logger } from './deps.ts';
import type { RecordFields, RecordSourceId, Scope } from './types.ts';

/**
 * The H4 words, in any letter case (01:15.3). "safe", "safely" and "safety" count only as whole words,
 * so "unsafe" and "safeguard" do not match, while "SAFE." and "safe-keeping" do.
 */
export const BANNED_WORDS: RegExp = /\b(?:safe|safely|safety)\b|risk-free|no risk/i;

/** The six H1 building phrases, in any letter case, anywhere in the text (01:15.4). */
export const BUILDING_PHRASES: RegExp = /your house|your home|your building|this house|this home|this building/i;

const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const WHITE_SPACE_CONTROLS = /[\t\n\v\f\r\u0085]/g;
const CONTROLS = /\p{Cc}/gu;
const FORMAT_CHARS = /\p{Cf}/gu;
// Emoji pictographs, skin tone modifiers, flag letters, the joiner, the emoji variation selector,
// the keycap mark and the tag characters used in subdivision flags.
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200D\uFE0F\u20E3]|[\u{E0020}-\u{E007F}]/gu;

/**
 * Cleans a recorded value before it goes into a template line (copy.md, 01:13.7).
 * All Unicode dashes (U+2010 to U+2015, U+2212, U+FE58, U+FE63, U+FF0D) become "-".
 * Tab, line feed, vertical tab, form feed, carriage return and next line become a space,
 * so two values never run together. Every other control character, every Cf format character
 * and every emoji is removed.
 */
export function cleanValue(v: string): string {
  return v.replace(DASHES, '-').replace(WHITE_SPACE_CONTROLS, ' ').replace(FORMAT_CHARS, '').replace(CONTROLS, '').replace(EMOJI, '');
}

// H5 numbers and dates (design section 13). A token never starts or ends inside a longer word,
// so ids that mix letters and digits ("LA1071009", "22071C") give nothing.
const NOT_AFTER_WORD = '(?<![\\p{L}\\p{N}_])';
const NOT_BEFORE_WORD = '(?![\\p{L}\\p{N}_])';
const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
] as const;
// Full names first, and "sept" before "sep", so the longest name wins.
const MONTH = `(?:${[...MONTH_NAMES, 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sept', 'sep', 'oct', 'nov', 'dec'].join('|')})(?!\\p{L})\\.?`;

// 1,183 and 1183; 12.5; 12.5%; -5 (a minus sign only when no letter or digit is right before it); 24th.
const NUMBER_SOURCE = `(?<num>(?:${NOT_AFTER_WORD}-)?${NOT_AFTER_WORD}(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?%?)(?:st|nd|rd|th)?${NOT_BEFORE_WORD}`;

const TOKEN = new RegExp(
  [
    // 2026-01-24, with an optional time such as T00:00:00.000Z, which is dropped.
    `${NOT_AFTER_WORD}(?<isoY>\\d{4})-(?<isoM>\\d{2})-(?<isoD>\\d{2})(?:T[\\d:.]+(?:Z|[+-]\\d{2}:?\\d{2})?)?${NOT_BEFORE_WORD}`,
    // 2025-12. Not when another "-digits" follows, so "1950-1960" reads as two years.
    `${NOT_AFTER_WORD}(?<ymY>\\d{4})-(?<ymM>\\d{2})(?![\\p{L}\\p{N}_]|-\\d)`,
    // 3/4/1950, month first.
    `${NOT_AFTER_WORD}(?<mdyM>\\d{1,2})/(?<mdyD>\\d{1,2})/(?<mdyY>\\d{4})${NOT_BEFORE_WORD}`,
    // January 24, 2026 and Jan. 24th 2026.
    `${NOT_AFTER_WORD}(?<nameM>${MONTH})\\s+(?<nameD>\\d{1,2})(?:st|nd|rd|th)?,?\\s+(?<nameY>\\d{4})${NOT_BEFORE_WORD}`,
    // December 2025 and Sept. 2025.
    `${NOT_AFTER_WORD}(?<myM>${MONTH})\\s+(?<myY>\\d{4})${NOT_BEFORE_WORD}`,
    NUMBER_SOURCE,
  ].join('|'),
  'giu',
);
const NUMBER = new RegExp(NUMBER_SOURCE, 'giu');

const pad2 = (n: number): string => String(n).padStart(2, '0');

function monthNumber(name: string): number {
  const key = name.toLowerCase().replace('.', '');
  return MONTH_NAMES.findIndex((m) => m.startsWith(key.slice(0, 3))) + 1;
}

/** True when year, month and day name a real calendar day, checked with a UTC round trip. */
function isCalendarDay(year: number, month: number, day: number): boolean {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function isoDay(year: string, month: number, day: number): string | null {
  return isCalendarDay(Number(year), month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
}

function isoMonth(year: string, month: number): string | null {
  return month >= 1 && month <= 12 ? `${year}-${pad2(month)}` : null;
}

/** The plain numbers in a piece of text that looked like a date but names no real day or month. */
function numbersOnly(text: string, out: Set<string>): void {
  for (const m of text.matchAll(NUMBER)) {
    const num = m.groups?.['num'];
    if (num !== undefined) out.add(num.replaceAll(',', ''));
  }
}

/**
 * The H5 tokens of a text (design section 13, 01:15.2). Full dates give YYYY-MM-DD, whether written
 * as 2026-01-24 (any time part is dropped), 1/24/2026 or January 24, 2026 (short month names and
 * ordinals too). Month and year give YYYY-MM. Numbers lose their thousands separators and keep a
 * decimal part, a percent sign and a minus sign as written; a year alone is a number. A date that
 * names no real day or month gives its numbers instead.
 */
export function numbersAndDates(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(TOKEN)) {
    const g = m.groups ?? {};
    let date: string | null | undefined;
    if (g['isoY'] !== undefined) date = isoDay(g['isoY'], Number(g['isoM']), Number(g['isoD']));
    else if (g['ymY'] !== undefined) date = isoMonth(g['ymY'], Number(g['ymM']));
    else if (g['mdyY'] !== undefined) date = isoDay(g['mdyY'], Number(g['mdyM']), Number(g['mdyD']));
    else if (g['nameY'] !== undefined) date = isoDay(g['nameY'], monthNumber(g['nameM'] ?? ''), Number(g['nameD']));
    else if (g['myY'] !== undefined) date = isoMonth(g['myY'], monthNumber(g['myM'] ?? ''));
    else if (g['num'] !== undefined) {
      out.add(g['num'].replaceAll(',', ''));
      continue;
    }
    if (date) out.add(date);
    else if (date === null) numbersOnly(m[0].replace(/^\p{L}+\.?/u, ' ').replace(/T[\d:.].*$/iu, ''), out);
  }
  return out;
}

/** The H5 tokens of a record: `numbersAndDates` of every string value, and every finite number value as written by String. */
export function recordTokens(record: RecordFields): Set<string> {
  const out = new Set<string>();
  for (const v of Object.values(record)) {
    if (typeof v === 'string') for (const t of numbersAndDates(v)) out.add(t);
    else if (typeof v === 'number' && Number.isFinite(v)) out.add(String(v));
  }
  return out;
}

/** The line that replaces any template line that fails a check in `finalizeLine` (design section 13). */
export const FALLBACK_LINE = 'The source record is linked below.';

// A dash other than hyphen-minus, a Cf format character, an emoji or a control character still in a
// filled line means a template bug (copy.md).
const COPY_FAULT = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]|\p{Cf}|\p{Cc}|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u;
const LIKELY_SERVE = /likely serve/i;
// "serves this address" or "serve this address" with no "likely " right before it (H9).
const SERVES_WITHOUT_LIKELY = /(?<!likely )\bserves? this address/i;

/**
 * True when a building phrase may stand in the line (H1 exceptions): only a flood zone line read at the
 * point or the address, and an address-level service line. Every other source and scope, including a
 * street-level service line and the water system, which is read at the point, may not use one.
 */
function buildingPhraseAllowed(source: RecordSourceId, scope: Scope): boolean {
  if (source === 'flood') return scope === 'point' || scope === 'address';
  if (source === 'nylsl') return scope === 'address';
  return false;
}

function failsWording(source: RecordSourceId, scope: Scope, line: string): boolean {
  if (COPY_FAULT.test(line)) return true;
  if (BANNED_WORDS.test(line)) return true;
  if (!buildingPhraseAllowed(source, scope) && BUILDING_PHRASES.test(line)) return true;
  if (source === 'water' && (!LIKELY_SERVE.test(line) || SERVES_WITHOUT_LIKELY.test(line))) return true;
  return false;
}

function failsNumbers(line: string, record: RecordFields): boolean {
  const known = recordTokens(record);
  for (const token of numbersAndDates(line)) if (!known.has(token)) return true;
  return false;
}

/**
 * The gate every template line passes through (design section 13). Step 1, cleaning the recorded values,
 * happens when the template is filled. Step 2 checks the wording: copy.md, H4, H1 and, for the water
 * source, H9. Step 3 checks that every number and date is in the record (H5). A line that fails is
 * replaced by FALLBACK_LINE, and one "honesty-fallback" event is logged with the source and kind only,
 * never the line or a record value (H8). The fallback line names no record, so it is kept as it is.
 */
export function finalizeLine(
  source: RecordSourceId,
  scope: Scope,
  line: string,
  record: RecordFields,
  logger: Logger,
): string {
  if (line === FALLBACK_LINE) return line;
  if (failsWording(source, scope, line) || failsNumbers(line, record)) {
    logger.log({ source, kind: 'honesty-fallback' });
    return FALLBACK_LINE;
  }
  return line;
}
