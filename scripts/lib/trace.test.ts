import fc from 'fast-check';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { topLevelKeys, trace, traceLine } from './trace.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'trace-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const at = new Date('2026-11-18T12:00:00.000Z');

describe('hook trace', () => {
  it('writes time, hook, top-level keys and what it did, one line per run', () => {
    const path = join(dir, 'kiro-hooks', 'trace.log');
    const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'fs_write', tool_input: { path: 'a.ts' } });
    trace(path, 'guard-evidence-log', input, 'allowed (exit 0)', at);
    trace(path, 'guard-evidence-log', 'nope', 'not checked', at);
    expect(readFileSync(path, 'utf8')).toBe(
      '2026-11-18T12:00:00.000Z\thook=guard-evidence-log\tkeys=hook_event_name,tool_name,tool_input\tdid=allowed (exit 0)\n' +
        '2026-11-18T12:00:00.000Z\thook=guard-evidence-log\tkeys=(not json)\tdid=not checked\n',
    );
  });

  it('marks empty, non-object and key-less input', () => {
    expect(topLevelKeys('')).toBe('(empty)');
    expect(topLevelKeys('[1,2]')).toBe('(not an object)');
    expect(topLevelKeys('{}')).toBe('(none)');
  });

  it('never writes a value from the input, whatever the input holds', () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.stringMatching(/^[a-z_]{1,12}$/), fc.stringMatching(/^[A-Za-z0-9 ]{6,30}$/), { minKeys: 1 }),
        (payload) => {
          const values = Object.values(payload).filter((v) => !Object.keys(payload).some((k) => k.includes(v)));
          const line = traceLine('h', JSON.stringify(payload), 'did', at);
          for (const v of values) expect(line).not.toContain(v);
        },
      ),
    );
  });

  it('replaces keys that are not plain identifiers', () => {
    expect(topLevelKeys(JSON.stringify({ '16 Other Ave': 1, ok: 2 }))).toBe('?,ok');
  });

  it('does nothing without a path and never throws', () => {
    expect(() => trace(undefined, 'h', '{}', 'did')).not.toThrow();
    expect(() => trace(join(dir, 'x\0bad', 'trace.log'), 'h', '{}', 'did')).not.toThrow();
  });
});
