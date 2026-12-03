// The model check (spec 03 design section 2, H5). Model text is shown whole or not at all.
import { BANNED_WORDS, BUILDING_PHRASES, numbersAndDates, recordTokens } from './honesty.ts';
import type { RecordFields, RecordSourceId, Scope } from './types.ts';

export const MAX_MODEL_CHARS = 400;
const FAULT = /[!\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]|\p{Cf}|\p{Cc}|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u;

function buildingPhraseAllowed(source: RecordSourceId | 'letter', scope: Scope): boolean {
  if (source === 'flood') return scope === 'point' || scope === 'address';
  if (source === 'nylsl') return scope === 'address';
  return false;
}

/** True when model text may be shown (03:4.3). */
export function checkModelText(text: string, records: RecordFields, scope: Scope, source: RecordSourceId | 'letter'): boolean {
  const t = text.trim();
  if (t === '' || t.length > MAX_MODEL_CHARS) return false;
  if (FAULT.test(t)) return false;
  if (BANNED_WORDS.test(t)) return false;
  if (!buildingPhraseAllowed(source, scope) && BUILDING_PHRASES.test(t)) return false;
  if (source === 'water' && (!/likely serve/i.test(t) || /(?<!likely )\bserves? this address/i.test(t))) return false;
  const known = recordTokens(records);
  for (const token of numbersAndDates(t)) if (!known.has(token)) return false;
  return true;
}

/** The model text when it passes the check, else the template text, whole (03:4.4). */
export function chooseText(
  model: string | null | undefined,
  template: string,
  records: RecordFields,
  scope: Scope,
  source: RecordSourceId | 'letter',
): string {
  return typeof model === 'string' && checkModelText(model, records, scope, source) ? model.trim() : template;
}
