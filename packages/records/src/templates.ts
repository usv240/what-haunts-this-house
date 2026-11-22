// Template lines (design section 12.2). Task 3.5 adds only the scope word. Later tasks add the templates.
import type { ScopeWord } from './types.ts';

const SCOPE_BY_LAST_WORD: Readonly<Record<string, ScopeWord>> = {
  county: 'this county',
  parish: 'this parish',
  borough: 'this borough',
  city: 'this city',
};

/**
 * The scope word for a Census county name, from its last word (01:2.8, H1).
 * The last whitespace-separated word, lowercased, picks "this county", "this parish", "this borough" or "this city".
 * Any other last word, an empty or blank name, or a missing name gives "this area".
 */
export function scopeWordFor(countyName: string | null | undefined): ScopeWord {
  const words = (countyName ?? '').trim().split(/\s+/);
  const last = (words[words.length - 1] ?? '').toLowerCase();
  return Object.hasOwn(SCOPE_BY_LAST_WORD, last) ? SCOPE_BY_LAST_WORD[last]! : 'this area';
}
