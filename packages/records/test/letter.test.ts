// Spec 03: the model check, the letter, the water request and the words route.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { FLOOD_INSURANCE_LINE } from '../src/classify.ts';
import { createLimiters } from '../src/handlers.ts';
import { BANNED_WORDS } from '../src/honesty.ts';
import { buildLetter, buildWaterRequest, letterText, requestText } from '../src/letter.ts';
import { checkModelText, chooseText } from '../src/model-check.ts';
import { createRecordsService } from '../src/service.ts';
import type { RecordBundle } from '../src/types.ts';
import { handleWordsRoute, type ModelClient, parseWords, voicesFor } from '../src/words.ts';
import { arbAnyText } from './arbitraries.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';
import { FakeHttp } from './fake-http.ts';
import { exampleNySteps, matchers, perdidoSteps } from './scripts.ts';

async function bundleFor(steps = perdidoSteps(), address = '1300 Perdido St, New Orleans, LA 70112'): Promise<RecordBundle> {
  const clock = new FakeClock(Date.UTC(2026, 11, 3));
  const svc = createRecordsService({ clock, http: new FakeHttp(clock, steps), logger: new CaptureLogger(), currentYear: 2026 });
  const p = svc.lookup(address);
  await clock.runAll();
  const r = await p;
  if (r.state !== 'bundle') throw new Error('no bundle');
  return r.bundle;
}

const record = { count: 39, latestDate: '2026-01-24', NRI_VER: 'December 2025', rating: 'Very High' };

describe('model check', () => {
  it('P03.1: shown text passes the check or equals the template', () => {
    fc.assert(
      fc.property(fc.oneof(arbAnyText, fc.constantFrom('This census tract is rated Very High for hurricanes.', 'In 1999 it flooded.', 'It is safe.')), (model) => {
        const template = 'The template line.';
        const shown = chooseText(model, template, record, 'tract', 'nri');
        expect(shown === template || checkModelText(shown, record, 'tract', 'nri')).toBe(true);
      }),
    );
  });
  it('P03.2: a number or date not in the records is replaced', () => {
    fc.assert(
      fc.property(fc.integer({ min: 40, max: 3000 }).filter((n) => n !== 2025 && n !== 2026), (n) => {
        expect(chooseText(`FEMA lists ${n} declarations for this parish.`, 'T', record, 'county', 'disasters')).toBe('T');
      }),
    );
    expect(chooseText('FEMA lists 39 declarations for this parish, the latest on January 24, 2026.', 'T', record, 'county', 'disasters')).not.toBe('T');
  });
  it('03:4.3 each rejection rule', () => {
    expect(checkModelText('Hi!', record, 'tract', 'nri')).toBe(false);
    expect(checkModelText('It is risk-free.', record, 'tract', 'nri')).toBe(false);
    expect(checkModelText('Your home is rated Very High.', record, 'tract', 'nri')).toBe(false);
    expect(checkModelText('A \u2014 B', record, 'tract', 'nri')).toBe(false);
    expect(checkModelText('X serves this address.', record, 'point', 'water')).toBe(false);
    expect(checkModelText('x'.repeat(401), record, 'tract', 'nri')).toBe(false);
  });
});

describe('letter', () => {
  it('P03.3: P03.4: a question block per finding, the facts, and the flood sentence only with the flag', async () => {
    const base = await bundleFor();
    await fc.assert(
      fc.asyncProperty(fc.boolean(), fc.subarray(base.findings), async (flag, findings) => {
        const b: RecordBundle = { ...base, findings, floodInsuranceStatement: flag, quietHouseLine: findings.length ? null : 'No high ratings on these records.' };
        const text = letterText(buildLetter(b, b.claims));
        for (const f of findings) expect(text).toContain(f.line);
        expect(text.includes(FLOOD_INSURANCE_LINE)).toBe(flag);
        expect(text).toContain('federal disaster declarations for this parish');
        expect(text).not.toMatch(BANNED_WORDS);
        expect(text).not.toMatch(/[!\u2013\u2014]/);
        expect(text).toContain('Has the property had flood or water damage?');
        if (findings.length === 0) expect(text).toContain('No high ratings on these records.');
      }),
      { numRuns: 30 },
    );
  });
  it('P03.5: the water request appears only with a service line finding and says likely serve', async () => {
    expect(buildWaterRequest(await bundleFor())).toBeNull();
    const ny = await bundleFor(exampleNySteps(), '16 Example Ave, Buffalo, NY 14202');
    const req = buildWaterRequest(ny)!;
    expect(requestText(req)).toContain('The inventory does not name the water system.');
    const withWater = await bundleFor(
      exampleNySteps().map((s) => (s.match === matchers.water ? { ...s, outcome: { status: 200, fixture: 'water/synthetic-overlap.json' } } : s)),
      '16 Example Ave, Buffalo, NY 14202',
    );
    expect(buildWaterRequest(withWater)!.to).toContain('likely serve');
  });
});

describe('words route', () => {
  const items = [{ id: 'hazard:HRCN', source: 'nri' as const, scope: 'tract' as const, line: 'Template.', record }];
  const model = (reply: string): ModelClient => ({ converse: async () => reply });
  // Spec 06 requirement 7 replaced the rewording with voice lines: a line that passes the voice check is kept, any number drops it.
  it('03:4.4 a passing line is kept and a made-up year is dropped', async () => {
    expect(await voicesFor(model('{"hazard:HRCN":"I pull at the shutters when the hurricane comes."}'), items, new CaptureLogger())).toEqual({
      'hazard:HRCN': 'I pull at the shutters when the hurricane comes.',
    });
    expect(await voicesFor(model('{"hazard:HRCN":"Since 1950 I pull at the shutters."}'), items, new CaptureLogger())).toEqual({});
    expect(parseWords('{"other":"x","hazard:HRCN":3}', new Set(['hazard:HRCN']))).toEqual({});
  });
  it('03:4.5 a model failure gives no words; 03:4.7 bad bodies give 400', async () => {
    const failing: ModelClient = { converse: async () => Promise.reject(new Error('down')) };
    const limits = createLimiters(new FakeClock(0), new Uint8Array(16), new CaptureLogger());
    const r = await handleWordsRoute(failing, limits, { method: 'POST', headers: {}, bodyText: JSON.stringify({ items }) });
    expect(r).toEqual({ status: 200, json: { items: [] } });
    expect((await handleWordsRoute(failing, limits, { method: 'POST', headers: {}, bodyText: '{"items":[{"id":1}]}' })).status).toBe(400);
  });
});
