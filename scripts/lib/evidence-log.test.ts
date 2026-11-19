import fc from 'fast-check';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { appendEntry, clean, GENESIS, HEADER, verifyFile, verifyText } from './evidence-log.ts';

let dir: string;
let log: string;
const at = new Date('2026-11-18T12:00:00.000Z');

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'evidence-'));
  log = join(dir, '.kiro', 'EVIDENCE.md');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('evidence log', () => {
  it('creates the file with the header and a first entry linked to the genesis hash', () => {
    const e = appendEntry(log, { via: 'hook', event: 'spec task completed', detail: 'task=1.1' }, at);
    expect(e.seq).toBe(1);
    expect(e.prev).toBe(GENESIS);
    const text = readFileSync(log, 'utf8');
    expect(text.startsWith(HEADER)).toBe(true);
    expect(text).toContain('- via: hook\n');
    expect(verifyFile(log)).toMatchObject({ ok: true });
  });

  it('a missing file verifies as an empty log', () => {
    expect(verifyFile(log)).toEqual({ ok: true, entries: [] });
  });

  it('any sequence of appends verifies and links each entry to the one before', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ via: fc.constantFrom('hook' as const, 'reporter' as const), detail: fc.string() }), {
          minLength: 1,
          maxLength: 12,
        }),
        (items) => {
          rmSync(log, { force: true });
          for (const item of items) appendEntry(log, { ...item, event: 'e' }, at);
          const result = verifyFile(log);
          expect(result.ok).toBe(true);
          if (!result.ok) return;
          expect(result.entries.map((e) => e.seq)).toEqual(items.map((_, i) => i + 1));
          result.entries.forEach((e, i) => expect(e.prev).toBe(i === 0 ? GENESIS : result.entries[i - 1]!.hash));
        },
      ),
      { numRuns: 30 },
    );
  });

  it('changing any single character of a log breaks verification', () => {
    appendEntry(log, { via: 'hook', event: 'spec task completed', detail: 'task=1.1' }, at);
    appendEntry(log, { via: 'reporter', event: 'property test failed', detail: 'P01.2: x' }, at);
    const text = readFileSync(log, 'utf8');
    fc.assert(
      fc.property(fc.integer({ min: 0, max: text.length - 1 }), fc.string({ minLength: 1, maxLength: 1 }), (i, ch) => {
        fc.pre(text[i] !== ch);
        const tampered = text.slice(0, i) + ch + text.slice(i + 1);
        expect(verifyText(tampered).ok).toBe(false);
      }),
      { numRuns: 500 },
    );
  });

  it('removing an entry from the middle breaks verification', () => {
    for (const d of ['a', 'b', 'c']) appendEntry(log, { via: 'hook', event: 'e', detail: d }, at);
    const text = readFileSync(log, 'utf8');
    const start = text.indexOf('\n## 2\n');
    const end = text.indexOf('\n## 3\n');
    expect(verifyText(text.slice(0, start) + text.slice(end))).toMatchObject({ ok: false });
  });

  it('refuses to append to a broken chain', () => {
    appendEntry(log, { via: 'hook', event: 'e', detail: 'one' }, at);
    writeFileSync(log, readFileSync(log, 'utf8').replace('detail: one', 'detail: two'));
    expect(() => appendEntry(log, { via: 'hook', event: 'e', detail: 'three' }, at)).toThrow(/does not verify/);
  });

  it('rejects an unknown via', () => {
    expect(() => appendEntry(log, { via: 'agent' as never, event: 'e', detail: 'x' }, at)).toThrow(/unknown via/);
  });

  it('cleans details to one plain line with no addresses', () => {
    expect(clean('line one\nline two \u2014 three \u2013 four \u{1F47B}')).toBe('line one line two - three - four');
    expect(clean('failed for 16 Example Ave')).toBe('failed for [address removed]');
    expect(clean('x'.repeat(400))).toHaveLength(300);
  });
});
