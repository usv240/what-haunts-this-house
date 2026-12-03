import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  BANNED_WORDS,
  BUILDING_PHRASES,
  cleanValue,
  FALLBACK_LINE,
  finalizeLine,
  numbersAndDates,
  recordTokens,
} from '../src/honesty.ts';
import { LOG_FIELDS } from '../src/log.ts';
import type { RecordFields, RecordSourceId, Scope } from '../src/types.ts';
import { arbAnyText } from './arbitraries.ts';
import { CaptureLogger } from './capture-logger.ts';

const EM_DASH = '\u2014';
const EN_DASH = '\u2013';
const GHOST = '\u{1F47B}';
const HOUSE = '\u{1F3E0}';
const THUMBS_UP_DARK = '\u{1F44D}\u{1F3FF}';
const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
const FLAG_US = '\u{1F1FA}\u{1F1F8}';
const HEART = '\u2764\uFE0F';

describe('BANNED_WORDS', () => {
  it.each(['safe', 'Safely', 'SAFETY', 'risk-free', 'no risk'])('01:15.3 H4 matches "%s"', (word) => {
    expect(BANNED_WORDS.test(word)).toBe(true);
  });

  it('01:15.3 H4 matches a banned word inside a sentence and before punctuation', () => {
    expect(BANNED_WORDS.test('The line at 16 EXAMPLE AVE is safe.')).toBe(true);
    expect(BANNED_WORDS.test('SAFE.')).toBe(true);
    expect(BANNED_WORDS.test('This tract has No Risk of floods')).toBe(true);
    expect(BANNED_WORDS.test('a RISK-FREE line')).toBe(true);
  });

  it.each(['unsafe', 'safeguard'])('01:15.3 H4 does not match "%s", where "safe" is part of a longer word', (word) => {
    expect(BANNED_WORDS.test(word)).toBe(false);
  });

  it('01:15.3 H4 gives the same answer when called twice on the same text', () => {
    expect(BANNED_WORDS.test('safe')).toBe(true);
    expect(BANNED_WORDS.test('safe')).toBe(true);
  });
});

describe('BUILDING_PHRASES', () => {
  const phrases = ['your house', 'your home', 'your building', 'this house', 'this home', 'this building'];

  it.each(phrases)('01:15.4 H1 matches "%s"', (phrase) => {
    expect(BUILDING_PHRASES.test(phrase)).toBe(true);
  });

  it.each(phrases)('01:15.4 H1 matches "%s" in upper case, title case and inside a sentence', (phrase) => {
    const title = phrase.replace(/\b\w/g, (c) => c.toUpperCase());
    expect(BUILDING_PHRASES.test(phrase.toUpperCase())).toBe(true);
    expect(BUILDING_PHRASES.test(title)).toBe(true);
    expect(BUILDING_PHRASES.test(`The record for ${phrase} on EXAMPLE AVE.`)).toBe(true);
  });

  it('01:15.4 H1 does not match the scope words or "every home"', () => {
    expect(BUILDING_PHRASES.test('The FEMA National Risk Index rates this census tract Very High.')).toBe(false);
    expect(BUILDING_PHRASES.test('EPA advises testing every home for radon.')).toBe(false);
    expect(BUILDING_PHRASES.test('FEMA lists 3 flood insurance claims in this ZIP code.')).toBe(false);
  });
});

describe('cleanValue', () => {
  it('01:13.7 turns an em dash and an en dash into "-"', () => {
    expect(cleanValue(`16 EXAMPLE AVE ${EM_DASH} rear`)).toBe('16 EXAMPLE AVE - rear');
    expect(cleanValue(`1950${EN_DASH}1960`)).toBe('1950-1960');
  });

  it('01:13.7 removes emoji, including modifiers, joined sequences, flags and the emoji variation selector', () => {
    expect(cleanValue(`EXAMPLE AVE ${GHOST}${HOUSE}`)).toBe('EXAMPLE AVE ');
    expect(cleanValue(`ok${THUMBS_UP_DARK}`)).toBe('ok');
    expect(cleanValue(`a${FAMILY}b`)).toBe('ab');
    expect(cleanValue(`${FLAG_US}14202`)).toBe('14202');
    expect(cleanValue(`${HEART} copper`)).toBe(' copper');
  });

  it('01:13.7 removes control characters, and turns white space controls into a space', () => {
    expect(cleanValue('Locid:\u0000 00000\u007F')).toBe('Locid: 00000');
    expect(cleanValue('copper\u0085')).toBe('copper ');
    expect(cleanValue('\u001B[31mLead')).toBe('[31mLead');
    expect(cleanValue('16 EXAMPLE\tAVE\r\n1950-01-01')).toBe('16 EXAMPLE AVE  1950-01-01');
  });

  it('01:13.7 keeps plain text, digits, hyphens and accented letters unchanged', () => {
    const plain = 'Non-Lead, 16 EXAMPLE AVE, ZIP 14202, 1950-01-01, Caf\u00e9 #REF\u0021 Err:508 (50%)';
    expect(cleanValue(plain)).toBe(plain);
  });

  it('01:13.7 for any text, the result holds no em or en dash, no emoji and no control character, and cleaning twice changes nothing', () => {
    fc.assert(
      fc.property(arbAnyText, (text) => {
        const out = cleanValue(text);
        expect(out).not.toMatch(/[\u2013\u2014]/);
        expect(out).not.toMatch(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u);
        expect(out).not.toMatch(/\p{Cc}/u);
        expect(cleanValue(out)).toBe(out);
      }),
    );
  });

  // 4.4: Unicode dashes normalized
  it('P01.27: cleanValue turns figure dash U+2010 into hyphen-minus', () => {
    expect(cleanValue('word\u2010word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns non-breaking hyphen U+2011 into hyphen-minus', () => {
    expect(cleanValue('word\u2011word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns figure dash U+2012 into hyphen-minus', () => {
    expect(cleanValue('word\u2012word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns en dash U+2013 into hyphen-minus', () => {
    expect(cleanValue('word\u2013word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns em dash U+2014 into hyphen-minus', () => {
    expect(cleanValue('word\u2014word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns horizontal bar U+2015 into hyphen-minus', () => {
    expect(cleanValue('word\u2015word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns minus sign U+2212 into hyphen-minus', () => {
    expect(cleanValue('word\u2212word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns small em dash U+FE58 into hyphen-minus', () => {
    expect(cleanValue('word\uFE58word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns small hyphen-minus U+FE63 into hyphen-minus', () => {
    expect(cleanValue('word\uFE63word')).toBe('word-word');
  });

  it('P01.27: cleanValue turns fullwidth hyphen-minus U+FF0D into hyphen-minus', () => {
    expect(cleanValue('word\uFF0Dword')).toBe('word-word');
  });

  // 4.4: Format characters removed
  it('P01.27: cleanValue removes zero-width space U+200B', () => {
    expect(cleanValue('word\u200Bword')).toBe('wordword');
  });

  it('P01.27: cleanValue removes BOM U+FEFF', () => {
    expect(cleanValue('word\uFEFFword')).toBe('wordword');
  });

  it('P01.27: cleanValue removes right-to-left override U+202E', () => {
    expect(cleanValue('word\u202Eword')).toBe('wordword');
  });

  it('P01.27: cleanValue removes left-to-right isolate U+2066', () => {
    expect(cleanValue('word\u2066word')).toBe('wordword');
  });

  // 4.4: Property test
  it('P01.27: cleanValue output never contains non-hyphen dashes or format characters', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const cleaned = cleanValue(s);
        // No dash other than U+002D
        expect(cleaned).not.toMatch(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/);
        // No Cf characters
        expect(cleaned).not.toMatch(/\p{Cf}/u);
      })
    );
  });
});

const sorted = (s: Set<string>): string[] => [...s].sort();

describe('numbersAndDates', () => {
  it.each([
    ['1,183', ['1183']],
    ['December 2025', ['2025-12']],
    ['2026-01-24T00:00:00.000Z', ['2026-01-24']],
    ['January 24, 2026', ['2026-01-24']],
    ['LA1071009', []],
    ['12.5%', ['12.5%']],
  ])('01:15.2 H5 "%s" gives %j', (text, expected) => {
    expect(sorted(numbersAndDates(text))).toEqual([...expected].sort());
  });

  it.each([
    ['3/4/1950', ['1950-03-04']],
    ['1950', ['1950']],
    ['Jan 24, 2026', ['2026-01-24']],
    ['Sept. 2025', ['2025-09']],
    ['January 24th, 2026', ['2026-01-24']],
    ['2025-12', ['2025-12']],
    ['-5', ['-5']],
    ['1950-1960', ['1950', '1960']],
    ['22071C', []],
    ['Err:508', ['508']],
    ['February 30, 2026', ['2026', '30']],
  ])('01:15.2 H5 open point: "%s" gives %j', (text, expected) => {
    expect(sorted(numbersAndDates(text))).toEqual([...expected].sort());
  });

  it('01:15.2 H5 finds every number and date in a template sentence', () => {
    const line =
      'FEMA lists 1,183 flood insurance claims in this ZIP code, in 42 years from 1978 to 2026. ' +
      'The most recent was declared on 2026-01-24: EXAMPLE STORM (LA1071009).';
    expect(sorted(numbersAndDates(line))).toEqual(['1183', '1978', '2026', '2026-01-24', '42']);
  });

  // A written token and the H5 form it must give.
  type Written = readonly [text: string, token: string];

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ] as const;
  const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
  const pad = (n: number): string => String(n).padStart(2, '0');
  const ordinal = (d: number): string =>
    d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th';
  const grouped = (n: number): string => n.toLocaleString('en-US');

  const arbDay = fc.record({
    year: fc.integer({ min: 1800, max: 2100 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 28 }),
  });

  const arbWritten: fc.Arbitrary<Written> = fc.oneof(
    fc.integer({ min: 0, max: 9_999_999 }).map((n): Written => [String(n), String(n)]),
    fc.integer({ min: 1000, max: 9_999_999 }).map((n): Written => [grouped(n), String(n)]),
    fc.tuple(fc.integer({ min: 0, max: 99_999 }), fc.stringMatching(/^\d{1,3}$/), fc.boolean()).map(
      ([n, frac, sep]): Written => [`${sep ? grouped(n) : n}.${frac}`, `${n}.${frac}`],
    ),
    fc.tuple(fc.integer({ min: 0, max: 100 }), fc.option(fc.stringMatching(/^\d{1,2}$/), { nil: undefined })).map(
      ([n, frac]): Written => {
        const v = frac === undefined ? String(n) : `${n}.${frac}`;
        return [`${v}%`, `${v}%`];
      },
    ),
    fc.integer({ min: 1, max: 99_999 }).map((n): Written => [`-${n}`, `-${n}`]),
    fc.integer({ min: 1800, max: 2100 }).map((y): Written => [String(y), String(y)]),
    fc.tuple(arbDay, fc.boolean()).map(([d, withTime]): Written => {
      const iso = `${d.year}-${pad(d.month)}-${pad(d.day)}`;
      return [withTime ? `${iso}T00:00:00.000Z` : iso, iso];
    }),
    fc.tuple(arbDay, fc.boolean(), fc.boolean()).map(([d, short, ord]): Written => {
      const name = short ? SHORT_MONTHS[d.month - 1] : MONTHS[d.month - 1];
      return [`${name} ${d.day}${ord ? ordinal(d.day) : ''}, ${d.year}`, `${d.year}-${pad(d.month)}-${pad(d.day)}`];
    }),
    arbDay.map((d): Written => [`${d.month}/${d.day}/${d.year}`, `${d.year}-${pad(d.month)}-${pad(d.day)}`]),
    arbDay.map((d): Written => [`${MONTHS[d.month - 1]} ${d.year}`, `${d.year}-${pad(d.month)}`]),
  );

  // Words that hold no number: plain words, made-up streets and ids that mix letters and digits.
  const arbFiller = fc.constantFrom(
    'FEMA lists', 'claims in this ZIP code', 'from', 'to', 'for this county', 'EXAMPLE AVE', 'OTHER ST',
    'zone AE', 'LA1071009', '22071C', 'the record', 'installed',
  );
  const arbSeparator = fc.constantFrom(' ', ', ', '. ', ': ', ' (', ') ', '; ');

  it('01:15.2 H5 every number and date written by a generator into a sentence is found, and nothing else', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.oneof(arbWritten.map((w) => ({ w })), arbFiller.map((f) => ({ f }))), arbSeparator), {
          minLength: 1,
          maxLength: 8,
        }),
        (parts) => {
          const text = parts.map(([p, sep]) => ('w' in p ? p.w[0] : p.f) + sep).join('');
          const expected = new Set(parts.flatMap(([p]) => ('w' in p ? [p.w[1]] : [])));
          expect(sorted(numbersAndDates(text))).toEqual(sorted(expected));
        },
      ),
    );
  });
});

describe('recordTokens', () => {
  it('01:15.2 H5 gives the tokens of every string value and every number value', () => {
    const record = {
      count: 1183,
      NRI_VER: 'December 2025',
      declarationDate: '2026-01-24T00:00:00.000Z',
      street_address: '16 EXAMPLE AVE',
      zip_code: '14202',
      public_sl_installation_or: '1950-01-01',
      PWSID: 'LA1071009',
      share: '12.5%',
      grouped: '1,183',
      change: -5,
      fraction: 0.25,
      SFHA: true,
      ZONE_SUBTY: null,
    };
    expect(sorted(recordTokens(record))).toEqual(
      ['-5', '0.25', '1183', '12.5%', '14202', '16', '1950-01-01', '2025-12', '2026-01-24'].sort(),
    );
  });

  it('01:15.2 H5 gives nothing for an empty record, booleans and null', () => {
    expect(recordTokens({})).toEqual(new Set());
    expect(recordTokens({ a: true, b: false, c: null, d: 'EXAMPLE AVE' })).toEqual(new Set());
  });
});

describe('finalizeLine', () => {
  type Case = readonly [source: RecordSourceId, scope: Scope, line: string, record: RecordFields];

  const run = (source: RecordSourceId, scope: Scope, line: string, record: RecordFields) => {
    const logger = new CaptureLogger();
    const out = finalizeLine(source, scope, line, record, logger);
    return { out, logger };
  };

  const expectReplaced = (source: RecordSourceId, scope: Scope, line: string, record: RecordFields): void => {
    const { out, logger } = run(source, scope, line, record);
    expect(out).toBe(FALLBACK_LINE);
    expect(logger.events).toEqual([{ source, kind: 'honesty-fallback' }]);
  };

  const expectKept = (source: RecordSourceId, scope: Scope, line: string, record: RecordFields): void => {
    const { out, logger } = run(source, scope, line, record);
    expect(out).toBe(line);
    expect(logger.events).toEqual([]);
  };

  const NRI_RECORD = { HRCN_RISKR: 'Very High', NRI_VER: 'December 2025' };
  const NRI_LINE = 'The FEMA National Risk Index rates this census tract Very High for hurricanes (December 2025).';
  const WATER_RECORD = { PWS_Name: 'EXAMPLE WATER', PWSID: 'LA1071009', Population_Served_Count: 1183 };
  const WATER_LINE = 'The water system that likely serves this address is EXAMPLE WATER (LA1071009), serving 1,183 people.';
  const FLOOD_RECORD = { FLD_ZONE: 'AE', SFHA_TF: 'T', DFIRM_ID: '22071C' };
  const NYLSL_RECORD = { street_address: '16 EXAMPLE AVE', sl_category: 'Lead', public_sl_installation_or: '1950-01-01' };

  it('01:15.2 01:15.3 01:15.4 H1 H4 H5 keeps a clean line unchanged and logs nothing', () => {
    expectKept('nri', 'tract', NRI_LINE, NRI_RECORD);
    expectKept('water', 'point', WATER_LINE, WATER_RECORD);
    expectKept('claims', 'zip', 'FEMA lists 1,183 flood insurance claims in this ZIP code.', { count: 1183 });
  });

  it.each<Case>([
    ['nri', 'tract', 'This census tract is safe from hail.', NRI_RECORD],
    ['disasters', 'county', 'FEMA lists no declarations, so this parish is Safely clear.', {}],
    ['radon', 'county', 'This county has no risk from radon. EPA advises testing every home for radon.', {}],
    ['claims', 'zip', 'Claims in this ZIP code show a RISK-FREE area.', {}],
    ['flood', 'point', 'FEMA maps this address in zone X, a place of SAFETY.', FLOOD_RECORD],
    ['nylsl', 'address', 'The service line at 16 EXAMPLE AVE is safe.', NYLSL_RECORD],
  ])('01:15.3 H4 replaces a line from %s at %s scope that holds a banned word: "%s"', (source, scope, line, record) => {
    expectReplaced(source, scope, line, record);
  });

  it.each<Case>([
    ['nri', 'tract', 'The FEMA National Risk Index rates this home Very High for hurricanes.', NRI_RECORD],
    ['disasters', 'county', 'FEMA declared a disaster that reached Your House in this parish.', {}],
    ['radon', 'county', 'EPA puts this building in radon zone 1. EPA advises testing every home for radon.', { RadonZone: 1 }],
    ['claims', 'zip', 'FEMA lists 1,183 claims in this ZIP code, near your home.', { count: 1183 }],
    ['water', 'point', 'The water system that likely serves this address also serves your building.', WATER_RECORD],
  ])('01:15.4 H1 replaces a line from %s at %s scope that holds a building phrase: "%s"', (source, scope, line, record) => {
    expectReplaced(source, scope, line, record);
  });

  it('01:15.4 H1 allows a building phrase in a flood zone line at the point and a service line at the address', () => {
    expectKept('flood', 'point', 'FEMA maps this home in flood zone AE, a special flood hazard area.', FLOOD_RECORD);
    expectKept(
      'nylsl',
      'address',
      'The inventory lists the service line at this building as Lead, installed 1950-01-01.',
      NYLSL_RECORD,
    );
  });

  it('01:15.4 H1 H3 replaces a building phrase in a street-level service line', () => {
    expectReplaced('nylsl', 'street', 'A service line on this street, at this house, is listed as Lead.', NYLSL_RECORD);
  });

  it.each([
    'The water system that serves this address is EXAMPLE WATER (LA1071009).',
    'EXAMPLE WATER (LA1071009) is the water system for this address.',
    'The water system that likely serves this address is EXAMPLE WATER. It serves this address.',
  ])('01:8.5 H9 replaces a water line that does not say the system likely serves the address: "%s"', (line) => {
    expectReplaced('water', 'point', line, WATER_RECORD);
  });

  it('01:8.5 H9 keeps water lines that say "likely serve" for one system and for several', () => {
    expectKept('water', 'point', WATER_LINE, WATER_RECORD);
    expectKept(
      'water',
      'point',
      'The water systems that likely serve this address are EXAMPLE WATER (LA1071009) and OTHER WATER.',
      WATER_RECORD,
    );
  });

  it.each<Case>([
    ['claims', 'zip', 'FEMA lists 1,184 flood insurance claims in this ZIP code.', { count: 1183 }],
    ['nri', 'tract', 'The FEMA National Risk Index rates this tract Very High (December 2024).', NRI_RECORD],
    ['nylsl', 'address', 'The inventory lists the service line as Lead, installed 1950-01-02.', NYLSL_RECORD],
    ['disasters', 'county', 'FEMA lists 3 declarations for this parish.', { distinctCount: 2 }],
  ])('01:15.2 H5 replaces a line from %s whose number or date is not in the record: "%s"', (source, scope, line, record) => {
    expectReplaced(source, scope, line, record);
  });

  it('01:15.2 H5 keeps a line whose numbers and dates are written differently from the record but match after normalization', () => {
    expectKept('disasters', 'county', 'The most recent was declared on January 24, 2026, for this parish.', {
      declarationDate: '2026-01-24T00:00:00.000Z',
    });
  });

  it.each([
    ['an em dash', `This census tract is rated Very High ${EM_DASH} hurricanes.`],
    ['an en dash', `This census tract is rated Very High ${EN_DASH} hurricanes.`],
    ['an emoji', `This census tract is rated Very High for hurricanes ${GHOST}`],
    ['a control character', 'This census tract is rated Very High\u0007 for hurricanes.'],
  ])('01:13.7 copy.md replaces a line that still holds %s', (_name, line) => {
    expectReplaced('nri', 'tract', line, NRI_RECORD);
  });

  it('01:15.3 H4 H8 writes exactly one event for a line with several faults, with only the LogEvent keys and no line or record text', () => {
    const logger = new CaptureLogger();
    const record = { street_address: '16 EXAMPLE AVE', zip_code: '14202', public_sl_installation_or: '1950-01-01' };
    const line = 'The line at 16 EXAMPLE AVE, ZIP 14202, in this home is safe since 1951.';
    expect(finalizeLine('nylsl', 'street', line, record, logger)).toBe(FALLBACK_LINE);
    expect(logger.events).toHaveLength(1);
    expect(Object.keys(logger.events[0] ?? {}).sort()).toEqual(['kind', 'source']);
    for (const key of Object.keys(logger.events[0] ?? {})) expect(LOG_FIELDS).toContain(key);
    const text = logger.text();
    for (const leak of ['EXAMPLE', '14202', '16', '1950', '1951', 'safe', 'home']) expect(text).not.toContain(leak);
  });

  it('01:15.3 H4 the fallback line passes the gate for every source and scope', () => {
    const sources: RecordSourceId[] = ['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims'];
    const scopes: Scope[] = ['address', 'point', 'street', 'tract', 'county', 'zip'];
    for (const source of sources) for (const scope of scopes) expectKept(source, scope, FALLBACK_LINE, {});
  });

  it('01:15.3 H4 for any line, the result is the line or the fallback, holds no banned word, and one event is written if and only if the line was replaced', () => {
    const arbSource = fc.constantFrom<RecordSourceId>('flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims');
    const arbScope = fc.constantFrom<Scope>('address', 'point', 'street', 'tract', 'county', 'zip');
    const arbLine = fc.oneof(
      arbAnyText,
      fc.constantFrom(NRI_LINE, WATER_LINE, 'safe', 'this home', 'No Risk', '1,183', 'likely serve'),
    );
    fc.assert(
      fc.property(arbSource, arbScope, arbLine, (source, scope, line) => {
        const logger = new CaptureLogger();
        const out = finalizeLine(source, scope, line, { count: 1183, NRI_VER: 'December 2025' }, logger);
        expect([line, FALLBACK_LINE]).toContain(out);
        expect(BANNED_WORDS.test(out)).toBe(false);
        expect(logger.events).toHaveLength(out === line ? 0 : 1);
      }),
    );
  });
});
