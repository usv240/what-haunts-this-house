import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkAll, checkFixtureText, isFixturePath, main, pathFromHook, ROOT } from './check-fixture.ts';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fixtures-'));
  mkdirSync(join(root, 'fixtures', 'census'), { recursive: true });
  vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const geocoder = JSON.stringify({ result: { addressMatches: [{ matchedAddress: '1300 PERDIDO ST, NEW ORLEANS, LA, 70112' }] } });

describe('checkFixtureText', () => {
  it('passes JSON that holds only the test address', () => {
    expect(checkFixtureText('fixtures/census/perdido.json', geocoder)).toEqual([]);
  });

  it('fails JSON that does not parse', () => {
    expect(checkFixtureText('fixtures/a.json', '{"a":')).toEqual([expect.stringMatching(/does not parse as JSON/)]);
  });

  it('fails files that are not JSON', () => {
    expect(checkFixtureText('fixtures/a.txt', 'hello')).toEqual(['fixtures/a.txt: fixtures must be .json files']);
  });

  it('fails other street addresses without repeating them', () => {
    const problems = checkFixtureText('fixtures/a.json', '[{"street_address":"16 EXAMPLE AVE"}]');
    expect(problems).toEqual(['fixtures/a.json: holds 1 street address(es) other than the test address']);
    expect(problems.join()).not.toContain('EXAMPLE');
  });
});

describe('paths', () => {
  it('recognizes files under fixtures/ only, skipping dotfiles', () => {
    expect(isFixturePath('fixtures/census/a.json', root)).toBe(true);
    expect(isFixturePath(join(root, 'fixtures', 'a.json'), root)).toBe(true);
    expect(isFixturePath('src/fixtures.json', root)).toBe(false);
    expect(isFixturePath('fixtures/.gitkeep', root)).toBe(false);
  });

  it('takes the saved path from argv first, then from the hook payload', () => {
    expect(pathFromHook('', ['fixtures/a.json'])).toBe('fixtures/a.json');
    expect(pathFromHook('{"file_path":"fixtures/b.json"}', ['{{filePath}}'])).toBe('fixtures/b.json');
    expect(pathFromHook('{"tool_input":{"path":"fixtures/c.json"}}', [])).toBe('fixtures/c.json');
    expect(pathFromHook('nope', [])).toBeUndefined();
  });
});

describe('check-fixture command', () => {
  it('ignores saves outside fixtures/', () => {
    writeFileSync(join(root, 'notes.txt'), '16 Example Ave');
    expect(main(['notes.txt'], () => '', root)).toBe(0);
  });

  it('exits 0 for a good fixture and 1 for a bad one', () => {
    writeFileSync(join(root, 'fixtures', 'census', 'good.json'), geocoder);
    writeFileSync(join(root, 'fixtures', 'bad.json'), '{"a":"12 Main St"}');
    expect(main(['fixtures/census/good.json'], () => '', root)).toBe(0);
    expect(main(['fixtures/bad.json'], () => '', root)).toBe(1);
    expect(main(['--all'], () => '', root)).toBe(1);
    expect(checkAll(root)).toHaveLength(1);
  });

  it('every recorded fixture in this repository passes', () => {
    expect(checkAll(ROOT)).toEqual([]);
  });
});
