// Spec 07 task 3: the basement card while the water system map is still answering (judge round 3, gap 10).
import { describe, expect, it } from 'vitest';
import { serviceLineNote } from '../src/explain.ts';
import { sampleBundle } from './helpers.ts';

describe('the basement card while the records arrive', () => {
  it('07:3.1 while the water system map has not answered, the card says it is still answering, never "was not read"', async () => {
    const b = await sampleBundle('perdido');
    const missing = { ...b, letterFacts: b.letterFacts.filter((f) => f.kind !== 'water-system'), checked: b.checked.filter((c) => c.source !== 'water') };
    const pending = { ...missing, checked: [...missing.checked, { source: 'water', label: 'water', result: 'pending', line: '' }] } as typeof b;
    for (const bb of [missing, pending]) {
      const note = serviceLineNote(bb)!;
      expect(note.lines.join(' ')).toContain('The EPA water system map is still answering.');
      expect(note.lines.join(' ')).not.toContain('was not read');
    }
  });

  it('07:3.2 when the water system map failed, the card still says it was not read', async () => {
    const b = await sampleBundle('perdido');
    const failed = {
      ...b,
      letterFacts: b.letterFacts.filter((f) => f.kind !== 'water-system'),
      checked: b.checked.map((c) => (c.source === 'water' ? { ...c, result: 'failed' } : c)),
    } as typeof b;
    expect(serviceLineNote(failed)!.lines.join(' ')).toContain('The EPA water system map was not read, so no water system is named here.');
  });
});
