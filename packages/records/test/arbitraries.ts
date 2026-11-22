// Shared fast-check generators (design section 15.3). Later tasks add more.
import fc from 'fast-check';
import type { Category } from '../src/normalize/category.ts';
import type { ScopeWord } from '../src/types.ts';

/**
 * The observed spellings in the table of 01:7.3, each with the category the table gives it.
 * Blank and the spreadsheet errors are not here: the table does not list them (01:7.4).
 */
export const TABLE_SPELLINGS: ReadonlyArray<readonly [string, Category]> = [
  ['Lead', 'lead'],
  ['lead', 'lead'],
  ['leads', 'lead'],
  ['GSLRR', 'galvanized requiring replacement'],
  ['Unknown', 'unknown'],
  ['unknown', 'unknown'],
  ['UNKNOWN-SL', 'unknown'],
  ['unknown SL', 'unknown'],
  ['Unknown - Lead Status Unknown', 'unknown'],
  ['un?known', 'unknown'],
  ['Non-Lead', 'non-lead'],
  ['non lead', 'non-lead'],
  ['Non-lead', 'non-lead'],
  ['non-Lead', 'non-lead'],
  ['Non lead', 'non-lead'],
  ['non-lead', 'non-lead'],
  ['Non -Lead', 'non-lead'],
  ['copper', 'non-lead'],
  ['Copper', 'non-lead'],
  ['plastic', 'non-lead'],
  ['no service', 'no service'],
  ['no serv.', 'no service'],
  ['no.serv.', 'no service'],
  ['n.s.', 'no service'],
];

/** Characters that are not letters: spaces, digits and punctuation. */
const NOT_LETTERS = [...' \t0123456789.,;:-_?!#()/\'"&*+=%@[]{}|<>~^`$'];

/** Gives each character of `s` a random letter case. */
function arbRandomCase(s: string): fc.Arbitrary<string> {
  return fc
    .array(fc.boolean(), { minLength: s.length, maxLength: s.length })
    .map((flips) => [...s].map((ch, i) => (flips[i] ? ch.toUpperCase() : ch.toLowerCase())).join(''));
}

/** Inserts up to 3 runs of non-letters at random places in `s`. */
function arbInsertNonLetters(s: string): fc.Arbitrary<string> {
  const arbRun = fc.array(fc.constantFrom(...NOT_LETTERS), { minLength: 1, maxLength: 3 }).map((cs) => cs.join(''));
  return fc
    .array(fc.tuple(fc.nat({ max: s.length }), arbRun), { maxLength: 3 })
    .map((inserts) => {
      let out = s;
      // Insert from the highest position down, so earlier positions stay valid.
      for (const [at, run] of [...inserts].sort((a, b) => b[0] - a[0])) {
        out = out.slice(0, at) + run + out.slice(at);
      }
      return out;
    });
}

export interface CategoryText {
  readonly spelling: string;
  readonly expected: Category;
  readonly text: string;
}

/** An observed spelling from 01:7.3, with random case and random spaces, digits and punctuation inserted. */
export const arbCategoryText: fc.Arbitrary<CategoryText> = fc
  .constantFrom(...TABLE_SPELLINGS)
  .chain(([spelling, expected]) =>
    arbRandomCase(spelling)
      .chain(arbInsertNonLetters)
      .map((text) => ({ spelling, expected, text })),
  );

/** The H4 words and nearby phrases, so text generators reach them. */
export const H4_WORDS = ['safe', 'Safely', 'SAFETY', 'risk-free', 'no risk', 'lead-free', 'non-lead'] as const;

/** Any text: plain strings, full Unicode, emoji, em and en dashes, and the H4 words. */
export const arbAnyText: fc.Arbitrary<string> = fc.oneof(
  fc.string(),
  fc.string({ unit: 'binary' }),
  fc.string({ unit: 'grapheme' }),
  fc.constantFrom('\u{1F47B}', '\u{1F3DA}\u{FE0F}', '\u2014', '\u2013', '', ' '),
  fc.constantFrom(...H4_WORDS),
  fc
    .array(fc.oneof(fc.string(), fc.constantFrom('\u2014', '\u2013', '\u{1F47B}', ...H4_WORDS)), { maxLength: 4 })
    .map((parts) => parts.join(' ')),
);

/** A spelling pair: the short USPS form and a long form that normalizes to it. */
export type Spelling = readonly [short: string, long: string];

/** Street suffixes, short form first. Each long form is one address normalization maps to the short form. */
export const SUFFIX_SPELLINGS: readonly Spelling[] = [
  ['AVE', 'AVENUE'],
  ['ST', 'STREET'],
  ['RD', 'ROAD'],
  ['DR', 'DRIVE'],
  ['BLVD', 'BOULEVARD'],
  ['LN', 'LANE'],
  ['CT', 'COURT'],
  ['PL', 'PLACE'],
  ['TER', 'TERRACE'],
  ['PKWY', 'PARKWAY'],
];

/** Directions, short form first. */
export const DIRECTION_SPELLINGS: readonly Spelling[] = [
  ['N', 'NORTH'],
  ['S', 'SOUTH'],
  ['E', 'EAST'],
  ['W', 'WEST'],
  ['NE', 'NORTHEAST'],
  ['NW', 'NORTHWEST'],
  ['SE', 'SOUTHEAST'],
  ['SW', 'SOUTHWEST'],
];

/** Made-up street words only, in the style of EXAMPLE and OTHER. None is a suffix or a direction. */
export const STREET_CORE_WORDS = ['EXAMPLE', 'OTHER', 'EXAMPLETON', 'OTHERWOOD', 'EXAMPLEMOOR', 'OTHERBROOK'] as const;

export interface HousePart {
  /** The house number: digits, with an optional letter ("12B") or "-digits" part ("37-10"). */
  readonly number: string;
  /** One or two made-up street words. */
  readonly core: readonly string[];
  readonly suffix: Spelling;
  /** An optional direction, before the core ("E EXAMPLE AVE") or after the suffix ("EXAMPLE AVE E"). */
  readonly direction: { readonly spelling: Spelling; readonly at: 'before' | 'after' } | null;
  /** The house part in short forms, upper case, single spaces, for example "16 E EXAMPLE AVE". */
  readonly text: string;
}

/** A house number: digits, optionally with one letter or a "-digits" part. */
export const arbHouseNumber: fc.Arbitrary<string> = fc
  .tuple(
    fc.integer({ min: 1, max: 99999 }),
    fc.oneof(
      fc.constant(''),
      fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      fc.integer({ min: 1, max: 99 }).map((n) => `-${n}`),
    ),
  )
  .map(([n, tail]) => `${n}${tail}`);

/** The street tokens of a house part, in order, with the chosen spelling of the suffix and the direction. */
export function streetTokens(hp: HousePart, form: { suffixLong: boolean; directionLong: boolean }): string[] {
  const suffix = hp.suffix[form.suffixLong ? 1 : 0];
  const dir = hp.direction ? hp.direction.spelling[form.directionLong ? 1 : 0] : null;
  return [
    ...(dir && hp.direction?.at === 'before' ? [dir] : []),
    ...hp.core,
    suffix,
    ...(dir && hp.direction?.at === 'after' ? [dir] : []),
  ];
}

/** A house part: a house number, a made-up street core, a suffix and an optional direction (design 15.3). */
export const arbHousePart: fc.Arbitrary<HousePart> = fc
  .record({
    number: arbHouseNumber,
    core: fc.array(fc.constantFrom(...STREET_CORE_WORDS), { minLength: 1, maxLength: 2 }),
    suffix: fc.constantFrom(...SUFFIX_SPELLINGS),
    direction: fc.option(
      fc.record({ spelling: fc.constantFrom(...DIRECTION_SPELLINGS), at: fc.constantFrom('before' as const, 'after' as const) }),
      { nil: null },
    ),
  })
  .map((p) => {
    const draft = { ...p, text: '' };
    return { ...p, text: [p.number, ...streetTokens(draft, { suffixLong: false, directionLong: false })].join(' ') };
  });

/** The observed county names in the example table of 01:2.8, verbatim, with their scope words. */
export const COUNTY_NAME_EXAMPLES: ReadonlyArray<readonly [string, ScopeWord]> = [
  ['Erie County', 'this county'],
  ['Orleans Parish', 'this parish'],
  ['Fairbanks North Star Borough', 'this borough'],
  ['Juneau City and Borough', 'this borough'],
  ['Richmond city', 'this city'],
  ['Carson City', 'this city'],
  ['Anchorage Municipality', 'this area'],
  ['Bethel Census Area', 'this area'],
  ['San Juan Municipio', 'this area'],
  ['District of Columbia', 'this area'],
  ['Capitol Planning Region', 'this area'],
];

/** The four last words that pick a scope word other than "this area" (01:2.8). */
export const SCOPE_SUFFIXES: ReadonlyArray<readonly [string, ScopeWord]> = [
  ['County', 'this county'],
  ['Parish', 'this parish'],
  ['Borough', 'this borough'],
  ['City', 'this city'],
];

export interface SuffixedCountyName {
  readonly name: string;
  readonly expected: ScopeWord;
}

/** One to three random letter words, followed by "County", "Parish", "Borough" or "City" in random case. */
export const arbSuffixedCountyName: fc.Arbitrary<SuffixedCountyName> = fc
  .tuple(
    fc.array(fc.stringMatching(/^[A-Za-z]{1,10}$/), { minLength: 1, maxLength: 3 }),
    fc.constantFrom(...SCOPE_SUFFIXES).chain(([suffix, expected]) =>
      arbRandomCase(suffix).map((text) => ({ text, expected })),
    ),
  )
  .map(([words, suffix]) => ({ name: [...words, suffix.text].join(' '), expected: suffix.expected }));

/**
 * A county name for P01.26 (design 15.4): an observed name from 01:2.8, a random name with a scope suffix,
 * any text, an empty name, or a missing one (null or undefined).
 */
export const arbCountyName: fc.Arbitrary<string | null | undefined> = fc.oneof(
  fc.constantFrom(...COUNTY_NAME_EXAMPLES.map(([name]) => name)),
  arbSuffixedCountyName.map((c) => c.name),
  arbAnyText,
  fc.constantFrom('', null, undefined),
);
