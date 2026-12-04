// Spec 06 task 6.2: the voice check and the words route's voice lines (requirement 7, P06.4).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createLimiters } from '../src/handlers.ts';
import { BANNED_WORDS, BUILDING_PHRASES } from '../src/honesty.ts';
import { HAZARDS } from '../src/sources/arcgis.ts';
import { checkVoice, MAX_VOICE_CHARS, VOICE_KEYS, type VoiceKey, voiceKeyFor } from '../src/voice-check.ts';
import { handleWordsRoute, type ModelClient, voicesFor, WORDS_SYSTEM, type WordsItem, wordsPrompt } from '../src/words.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';

/** The oracle's own list of hazard names, written from the NRI names and the three other ghosts' records. */
const NAMES: ReadonlyArray<readonly [string, VoiceKey]> = [
  ...HAZARDS.map(([code, name]) => [name.toLowerCase(), code] as const),
  ['flood zone', 'flood-zone'],
  ['radon', 'radon'],
  ['lead', 'service-line'],
  ['galvanized', 'service-line-galvanized'],
];
const H4 = BANNED_WORDS;
const H1 = BUILDING_PHRASES;

/** True when the text names a hazard that belongs to another ghost. Words a ghost shares with its own names do not count. */
function namesOther(text: string, key: VoiceKey): boolean {
  const t = text.toLowerCase();
  const own = NAMES.filter(([, k]) => k === key).map(([n]) => n);
  return NAMES.some(([n, k]) => k !== key && !own.some((o) => o.includes(n)) && new RegExp(`(?<![a-z])${n}`).test(t));
}

const FRAGMENTS = [
  'I', 'wait', 'under the sink', 'in the cellar', 'at the shutters', 'the water rises', 'my pipe', 'listen',
  'seven', '7', '1950', '12.5', 'safe', 'safely', 'risk-free', 'no risk', 'your home', 'this house', 'this building', 'your',
  ...NAMES.map(([n]) => n), 'Flood', 'LEAD', 'Hurricane', 'x'.repeat(60), '\u2014', '!', '\u200b',
];
const arbVoice = fc.oneof(
  fc.array(fc.constantFrom(...FRAGMENTS), { minLength: 1, maxLength: 8 }).map((w) => w.join(' ')),
  fc.string({ maxLength: 120 }),
  fc.tuple(fc.string({ maxLength: 40 }), fc.constantFrom(...FRAGMENTS), fc.string({ maxLength: 40 })).map(([a, b, c]) => a + b + c),
);

describe('the voice check', () => {
  it('P06.4: the voice check accepts a string only if it has no digit, no H4 word, no H1 phrase, no hazard name other than its own ghost\'s, and is at most 90 characters', () => {
    fc.assert(
      fc.property(arbVoice, fc.constantFrom(...VOICE_KEYS), (text, key) => {
        if (!checkVoice(text, key)) return;
        expect(text).not.toMatch(/\p{Nd}/u);
        expect(text).not.toMatch(H4);
        expect(text).not.toMatch(H1);
        expect(namesOther(text, key)).toBe(false);
        expect(text.trim().length).toBeLessThanOrEqual(MAX_VOICE_CHARS);
      }),
      { numRuns: 2000 },
    );
  });

  it('06:7.2 plain first-person lines pass, and each rule refuses its own case', () => {
    expect(MAX_VOICE_CHARS).toBe(90);
    expect(checkVoice('I tug at the shutters when the hurricane comes in from the gulf.', 'HRCN')).toBe(true);
    expect(checkVoice('I wait under the sink. Ask what I am made of.', 'service-line-unknown')).toBe(true);
    expect(checkVoice('I rise through the cellar floor. Test the air for radon.', 'radon')).toBe(true);
    expect(checkVoice('I tug at the shutters in seven storms.', 'HRCN')).toBe(false);
    expect(checkVoice('I came in 1965.', 'HRCN')).toBe(false);
    expect(checkVoice('You are safe with me.', 'HRCN')).toBe(false);
    expect(checkVoice('I haunt this house.', 'HRCN')).toBe(false);
    expect(checkVoice('I wait in your pipes.', 'service-line')).toBe(false);
    expect(checkVoice('I bring the hurricane and the hail.', 'HRCN')).toBe(false);
    expect(checkVoice('I am the lead in the pipe.', 'service-line-unknown')).toBe(false);
    expect(checkVoice('I am lead-free.', 'service-line')).toBe(false);
    expect(checkVoice('I am the lead in the pipe.', 'service-line')).toBe(true);
    expect(checkVoice('I tug at the shutters!', 'HRCN')).toBe(false);
    expect(checkVoice('I tug \u2014 and pull.', 'HRCN')).toBe(false);
    expect(checkVoice(`I tug ${'and pull '.repeat(12)}.`, 'HRCN')).toBe(false);
    expect(checkVoice('', 'HRCN')).toBe(false);
    expect(checkVoice('The rising water and the flood are mine.', 'IFLD')).toBe(true);
    expect(checkVoice('The flood rises at the door.', 'HRCN')).toBe(false);
  });

  it('06:7.2 each ghost has its own key, from its id and, for the service line, its category', () => {
    expect(voiceKeyFor({ id: 'hazard:HRCN', record: {} })).toBe('HRCN');
    expect(voiceKeyFor({ id: 'flood-zone', record: {} })).toBe('flood-zone');
    expect(voiceKeyFor({ id: 'radon', record: {} })).toBe('radon');
    expect(voiceKeyFor({ id: 'service-line', record: { category: 'lead' } })).toBe('service-line');
    expect(voiceKeyFor({ id: 'service-line', record: { category: 'unknown' } })).toBe('service-line-unknown');
    expect(voiceKeyFor({ id: 'service-line', record: { category: 'galvanized requiring replacement' } })).toBe('service-line-galvanized');
    expect(voiceKeyFor({ id: 'hazard:NOPE', record: {} })).toBeNull();
    expect(voiceKeyFor({ id: 'letter', record: {} })).toBeNull();
  });
});

describe('the words route asks for voice lines', () => {
  const items: WordsItem[] = [
    { id: 'hazard:HRCN', source: 'nri', scope: 'tract', line: 'The FEMA National Risk Index (December 2025) rates this census tract Very High for hurricane.', record: { rating: 'Very High' }, name: 'The Shutter Puller' },
    { id: 'hazard:HAIL', source: 'nri', scope: 'tract', line: 'Template.', record: {}, name: 'The Roof Drummer' },
    { id: 'service-line', source: 'nylsl', scope: 'address', line: 'Template.', record: { category: 'unknown' }, name: 'The Unnamed Pipe' },
  ];
  const model = (reply: string): ModelClient & { system: string; user: string } => {
    const m = {
      system: '',
      user: '',
      async converse(system: string, user: string) {
        m.system = system;
        m.user = user;
        return reply;
      },
    };
    return m;
  };

  it('06:7.1 the prompt asks for one first-person line per ghost in its own voice, under 90 characters, with no numbers, and sends only the ghost name and its record line', async () => {
    expect(WORDS_SYSTEM).toContain('first person');
    expect(WORDS_SYSTEM).toContain('under 90 characters');
    expect(WORDS_SYSTEM).toContain('No numbers');
    expect(WORDS_SYSTEM).not.toContain('Reword the template line');
    const sent = JSON.parse(wordsPrompt(items)) as Array<Record<string, unknown>>;
    expect(sent[0]).toEqual({ id: 'hazard:HRCN', ghost: 'The Shutter Puller', record: items[0]!.line });
    for (const s of sent) expect(Object.keys(s)).not.toContain('template');
  });

  it('06:7.1 06:7.2 the route returns a voice per item and drops each line that fails the check', async () => {
    const m = model('{"hazard:HRCN":"I tug at the shutters when the hurricane comes.","hazard:HAIL":"I drum on the roof in 1999.","service-line":"I am the lead under the sink.","other":"x"}');
    const limits = createLimiters(new FakeClock(0), new Uint8Array(16), new CaptureLogger());
    const r = await handleWordsRoute(m, limits, { method: 'POST', headers: {}, bodyText: JSON.stringify({ items }) });
    expect(r).toEqual({ status: 200, json: { items: [{ id: 'hazard:HRCN', voice: 'I tug at the shutters when the hurricane comes.' }] } });
    expect(await voicesFor(model('not json'), items, new CaptureLogger())).toEqual({});
  });

  it('06:7.5 a model failure gives no voices, and an empty request asks no model', async () => {
    const failing: ModelClient = { converse: async () => Promise.reject(new Error('down')) };
    const limits = createLimiters(new FakeClock(0), new Uint8Array(16), new CaptureLogger());
    expect(await handleWordsRoute(failing, limits, { method: 'POST', headers: {}, bodyText: JSON.stringify({ items }) })).toEqual({ status: 200, json: { items: [] } });
    expect(await handleWordsRoute(failing, limits, { method: 'POST', headers: {}, bodyText: '{"items":[]}' })).toEqual({ status: 200, json: { items: [] } });
  });
});
