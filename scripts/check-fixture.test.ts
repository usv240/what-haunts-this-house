import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

  it('01:16.5 accepts fixtures/README.md when it holds no street address other than the allowed ones', () => {
    const readme =
      '# Fixtures\n\n- 42.9300, -78.8700: public land in Delaware Park, Buffalo. Stands in for 16 EXAMPLE AVE.\n' +
      '- 1300 Perdido St, New Orleans, LA 70112: the test address.\n';
    expect(checkFixtureText('fixtures/README.md', readme)).toEqual([]);
  });

  it('01:16.5 fails fixtures/README.md when it holds another street address, without repeating it', () => {
    const problems = checkFixtureText('fixtures/README.md', 'Recorded near 12 Other St.\n');
    expect(problems).toEqual(['fixtures/README.md: holds 1 street address(es) other than the test address']);
    expect(problems.join()).not.toContain('Other');
  });

  it('01:16.5 still fails every other non-JSON file under fixtures/, including a README in a subfolder', () => {
    for (const name of ['fixtures/notes.md', 'fixtures/nylsl/README.md', 'fixtures/readme.txt', 'fixtures/README.md.bak']) {
      expect(checkFixtureText(name, 'hello')).toEqual([`${name}: fixtures must be .json files`]);
    }
  });

  it('fails other street addresses without repeating them', () => {
    const problems = checkFixtureText('fixtures/a.json', '[{"street_address":"16 OTHER AVE"}]');
    expect(problems).toEqual(['fixtures/a.json: holds 1 street address(es) other than the test address']);
    expect(problems.join()).not.toContain('OTHER');
  });

  it('passes a New York inventory row whose house number and street were replaced by 16 EXAMPLE AVE', () => {
    const row = JSON.stringify([
      {
        locality: 'BUFFALO',
        street_address: '16 EXAMPLE AVE',
        zip_code: '14202',
        sl_category: 'Lead',
        customer_sl_material: 'Lead including lead-lined',
        public_sl_installation_or: '1950-01-01',
        customer_sl_installation: '0',
      },
    ]);
    expect(checkFixtureText('fixtures/nylsl/address-level-lead.json', row)).toEqual([]);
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
    writeFileSync(join(root, 'fixtures', 'bad.json'), '{"a":"12 OTHER ST"}');
    expect(main(['fixtures/census/good.json'], () => '', root)).toBe(0);
    expect(main(['fixtures/bad.json'], () => '', root)).toBe(1);
    expect(main(['--all'], () => '', root)).toBe(1);
    expect(checkAll(root)).toHaveLength(1);
  });

  it('01:16.5 --all and a single save both accept a clean fixtures/README.md', () => {
    writeFileSync(join(root, 'fixtures', 'census', 'good.json'), geocoder);
    writeFileSync(join(root, 'fixtures', 'README.md'), '# Fixtures\n\nOnly made-up points and 16 EXAMPLE AVE.\n');
    expect(checkAll(root)).toEqual([]);
    expect(main(['--all'], () => '', root)).toBe(0);
    expect(main(['fixtures/README.md'], () => '', root)).toBe(0);
  });

  it('traces each save with the input keys and the outcome, never the path', () => {
    const tracePath = join(root, 'trace.log');
    writeFileSync(join(root, 'fixtures', 'census', 'good.json'), geocoder);
    writeFileSync(join(root, 'fixtures', 'bad.json'), '{"a":"12 OTHER ST"}');
    const payload = (p: string) => () => JSON.stringify({ cwd: root, hook_event_name: 'PostFileSave', file_path: p });
    main([], payload('fixtures/census/good.json'), root, tracePath);
    main([], payload('fixtures/bad.json'), root, tracePath);
    main([], payload('src/private-notes.ts'), root, tracePath);
    main(['--all'], () => '', root, tracePath);
    const lines = readFileSync(tracePath, 'utf8').trim().split('\n');
    expect(lines.map((l) => l.split('\t').slice(1).join('\t'))).toEqual([
      'hook=fixture-check\tkeys=cwd,hook_event_name,file_path\tdid=checked: passed (exit 0)',
      'hook=fixture-check\tkeys=cwd,hook_event_name,file_path\tdid=checked: 1 problem(s) (exit 1)',
      'hook=fixture-check\tkeys=cwd,hook_event_name,file_path\tdid=skipped: not under fixtures/ (exit 0)',
    ]);
    expect(lines.join()).not.toMatch(/good\.json|bad\.json|private-notes/);
  });

  it('every recorded fixture in this repository passes', () => {
    expect(checkAll(ROOT)).toEqual([]);
  });
});
