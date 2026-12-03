// Spec 05 task 7.3: every property declared in a spec's design.md is named at the start of a test (05:6.3).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * Every property id a design.md names. Specs 01 to 03 declare some in prose, revision rows and test-plan tables, not only
 * in a properties table, so every mention counts.
 */
export function declaredIds(markdown: string): string[] {
  return [...new Set([...markdown.matchAll(/\b(P\d{2}\.\d+)\b/g)].map((m) => m[1]!))];
}

/** Ids named at the start of a test name, as testing.md says: it('P01.4: ...'), or a run of them: it('P02.1: P02.4: ...'). */
export function testedIds(source: string): string[] {
  return [...source.matchAll(/\bit(?:\.\w+)?\(\s*[`'"]((?:P\d{2}\.\d+:?\s*)+)/g)].flatMap((m) => m[1]!.match(/P\d{2}\.\d+/g) ?? []);
}

function files(dir: string, keep: (f: string) => boolean): string[] {
  return readdirSync(dir).flatMap((e) => {
    if (e === 'node_modules' || e.startsWith('.next') || e === 'out' || e === 'dist') return [];
    const full = join(dir, e);
    return statSync(full).isDirectory() ? files(full, keep) : keep(full) ? [full] : [];
  });
}

describe('property ids', () => {
  it('05:6.3 the parsers read a declaration row and a test name, and nothing else', () => {
    expect(declaredIds('| P01.4 | x | y |\n| Id | P01.5 |\ntext P01.6 and P01.4')).toEqual(['P01.4', 'P01.5', 'P01.6']);
    expect(testedIds("it('P01.4: x', ...); it(`P02.1: P02.4: y`); // P03.1\nit('01:2.3 P04.1 later')")).toEqual(['P01.4', 'P02.1', 'P02.4']);
  });

  it('05:6.3 every property in every design.md has a test whose name starts with its id', () => {
    const specs = join(ROOT, '.kiro', 'specs');
    const declared = readdirSync(specs).flatMap((s) => {
      const d = join(specs, s, 'design.md');
      try {
        return declaredIds(readFileSync(d, 'utf8'));
      } catch {
        return [];
      }
    });
    const tests = [...files(join(ROOT, 'packages'), (f) => /\.test\.tsx?$/.test(f)), ...files(join(ROOT, 'scripts'), (f) => /\.test\.ts$/.test(f))];
    const tested = new Set(tests.flatMap((f) => testedIds(readFileSync(f, 'utf8'))));
    expect(declared.length).toBeGreaterThanOrEqual(47);
    expect(declared.filter((id) => !tested.has(id))).toEqual([]);
  });
});
