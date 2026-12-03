// Spec 04 task 3.1: the headline sums the recorded grouped reply by normalized category.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HEADLINE } from '../packages/web/src/headline.ts';
import { sumByCategory } from './lib/headline.ts';

const rows: unknown = JSON.parse(readFileSync(new URL('../fixtures/nylsl/grouped-categories.json', import.meta.url), 'utf8'));

describe('headline', () => {
  it('04:1.1 the recorded grouped reply sums to the stored headline', () => {
    const t = sumByCategory(rows);
    expect(t.total).toBe(5_863_097);
    expect(t.lead).toBe(418_101);
    expect(t['galvanized requiring replacement']).toBe(48_066);
    expect(t.unknown).toBe(2_013_360);
    expect(t.lead + t['galvanized requiring replacement'] + t.unknown).toBe(2_479_527);
    for (const n of ['5,863,097', '418,101', '48,066', '2,013,360', '2,479,527']) expect(HEADLINE.line).toContain(n);
  });
  it('04:1.3 the grouped reply holds no address field', () => {
    expect(JSON.stringify(rows)).not.toMatch(/street_address|zip_code|location/);
  });
});
