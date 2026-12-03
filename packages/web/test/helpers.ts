// Shared helpers for the web tests.
import type { RecordBundle } from '@what-haunts/records';
import { runSample, SAMPLES } from '../src/samples.ts';

export async function sampleBundle(id: 'perdido' | 'example-ny'): Promise<RecordBundle> {
  const r = await runSample(SAMPLES.find((s) => s.id === id)!, 2026);
  if (r.state !== 'bundle') throw new Error('no bundle');
  return r.bundle;
}