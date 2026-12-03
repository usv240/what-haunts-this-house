// Spec 05 task 2.1: the largest words request a real house sends fits the words route's caps (05:3.3).
import { createRecordsService, HAZARDS, MAX_WORDS_BYTES, MAX_WORDS_ITEMS, realClock, silentLogger } from '@what-haunts/records';
import { describe, expect, it } from 'vitest';
import sfha from '../../../fixtures/nfhl/sfha-public-land-barataria-preserve.json';
import nriNy from '../../../fixtures/nri/buffalo-city-hall-tract.json';
import { fixtureHttp } from '../src/clients.ts';
import { SAMPLES } from '../src/samples.ts';
import { wordsItems } from '../src/words-client.ts';

/** The New York sample with every hazard rated Relatively High and the point in a special flood hazard area. */
async function fullestHouse() {
  const ny = SAMPLES.find((s) => s.id === 'example-ny')!;
  const nri = structuredClone(nriNy) as { features: Array<{ attributes: Record<string, string> }> };
  for (const [code] of HAZARDS) nri.features[0]!.attributes[`${code}_RISKR`] = 'Relatively High';
  const routes = ny.routes.map((r, i) => (i === 1 ? ([r[0], sfha] as const) : i === 2 ? ([r[0], nri] as const) : r));
  const svc = createRecordsService({ clock: realClock, http: fixtureHttp(routes), logger: silentLogger, currentYear: 2026 });
  const r = await svc.lookup(ny.address);
  if (r.state !== 'bundle') throw new Error('no bundle');
  return r.bundle;
}

describe('words request size', () => {
  it('05:3.3 the fullest house has 21 findings, and its words request fits MAX_WORDS_BYTES', async () => {
    const b = await fullestHouse();
    expect(b.findings).toHaveLength(MAX_WORDS_ITEMS);
    const body = JSON.stringify({ items: wordsItems(b.findings) });
    expect(new TextEncoder().encode(body).length).toBeLessThanOrEqual(MAX_WORDS_BYTES);
  });
});
