// The voice check (spec 06 requirement 7.2, design section 6, P06.4). Run on the server and again in the page.
// A voice line is one short sentence a ghost says in its own voice, written by the model. It holds no record
// value, so it may hold no number at all, and it may name no hazard but its own ghost's.
import { BANNED_WORDS, BUILDING_PHRASES } from './honesty.ts';
import { HAZARDS } from './sources/arcgis.ts';
import type { HazardCode, RecordFields } from './types.ts';

export const MAX_VOICE_CHARS = 90;

/** Whose voice: a risk index hazard, the flood zone, radon, or the service line by its category (H2). */
export type VoiceKey = HazardCode | 'flood-zone' | 'radon' | 'service-line' | 'service-line-galvanized' | 'service-line-unknown';
export const VOICE_KEYS: readonly VoiceKey[] = [
  ...HAZARDS.map(([c]) => c),
  'flood-zone',
  'radon',
  'service-line',
  'service-line-galvanized',
  'service-line-unknown',
];

/** The key for a words item or a finding, from its id and, for the service line, its category. Null for anything else. */
export function voiceKeyFor(item: { id: string; record: RecordFields }): VoiceKey | null {
  if (item.id.startsWith('hazard:')) {
    const code = item.id.slice('hazard:'.length);
    return HAZARDS.some(([c]) => c === code) ? (code as HazardCode) : null;
  }
  if (item.id === 'flood-zone' || item.id === 'radon') return item.id;
  if (item.id === 'service-line') {
    const c = item.record.category;
    if (c === 'lead') return 'service-line';
    if (c === 'galvanized requiring replacement') return 'service-line-galvanized';
    return 'service-line-unknown';
  }
  return null;
}

/**
 * Each hazard word and the ghosts that may say it. A word starts after a non-letter and may run on ("leads",
 * "hailstones"), so no longer word hides a hazard. "flood" alone belongs to the three flood ghosts.
 */
const HAZARD_WORDS: ReadonlyArray<{ re: RegExp; owners: ReadonlySet<VoiceKey> }> = [
  ...HAZARDS.map(([code, name]) => ({ re: new RegExp(`(?<![a-z])${name.toLowerCase().replace(' ', '\\s+')}`, 'i'), owners: new Set<VoiceKey>([code]) })),
  { re: /(?<![a-z])volcan/i, owners: new Set<VoiceKey>(['VLCN']) },
  { re: /(?<![a-z])flood/i, owners: new Set<VoiceKey>(['IFLD', 'CFLD', 'flood-zone']) },
  { re: /(?<![a-z])flood\s+zone|special\s+flood\s+hazard/i, owners: new Set<VoiceKey>(['flood-zone']) },
  { re: /(?<![a-z])radon/i, owners: new Set<VoiceKey>(['radon']) },
  { re: /(?<![a-z])lead/i, owners: new Set<VoiceKey>(['service-line']) },
  { re: /(?<![a-z])galvani[sz]/i, owners: new Set<VoiceKey>(['service-line-galvanized']) },
];

// A dash other than the hyphen, an exclamation mark, a format or control character, or an emoji (copy.md).
const FAULT = /[!\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]|\p{Cf}|\p{Cc}|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u;
// Any digit in any script, and number words, so no number slips past H5 in words.
const DIGIT = /\p{Nd}|\p{No}/u;
const NUMBER_WORDS =
  /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|millions?|billions?|dozens?|once|twice|thrice|first|second|third|half)\b/i;
// The page never speaks to the visitor about their own place: "your" and the H2 words for the line.
const PLACE_WORDS = /\byour\b|lead-free|non-lead|\bunleaded\b/i;

/** True when a voice line may be shown for the ghost with this key (06:7.2). */
export function checkVoice(text: string, key: VoiceKey): boolean {
  if (typeof text !== 'string') return false;
  const t = text.trim();
  if (t === '' || t.length > MAX_VOICE_CHARS) return false;
  if (FAULT.test(text) || DIGIT.test(text) || NUMBER_WORDS.test(t)) return false;
  if (BANNED_WORDS.test(t) || BUILDING_PHRASES.test(t) || PLACE_WORDS.test(t)) return false;
  for (const w of HAZARD_WORDS) if (!w.owners.has(key) && w.re.test(t)) return false;
  return true;
}
