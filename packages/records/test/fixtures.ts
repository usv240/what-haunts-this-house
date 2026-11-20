// Fixture loader for tests: reads fixtures/<source>/<case>.json at the repository root.
import { readFileSync } from 'node:fs';
import { isAbsolute, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIXTURES_ROOT = fileURLToPath(new URL('../../../fixtures/', import.meta.url));

export function loadFixture(name: string, root: string = FIXTURES_ROOT): unknown {
  const clean = normalize(name);
  if (isAbsolute(name) || clean.split(sep).includes('..') || clean.split('/').includes('..')) {
    throw new Error(`bad fixture path: ${name}`);
  }
  return JSON.parse(readFileSync(join(root, clean), 'utf8'));
}
