// Fixture check: a recorded fixture must parse as JSON and hold no street address except the brief's
// test address or the placeholder street EXAMPLE (see lib/address.ts).
//   node scripts/check-fixture.ts <file>   Check one file (the PostFileSave hook passes the path on stdin or argv).
//   node scripts/check-fixture.ts --all    Check every file under fixtures/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findAddresses } from './lib/address.ts';
import { DEFAULT_TRACE, trace } from './lib/trace.ts';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const FIXTURES_DIR = join(ROOT, 'fixtures');

export function isFixturePath(path: string, root: string = ROOT): boolean {
  const rel = relative(root, resolve(root, path)).split(sep).join('/');
  return rel.startsWith('fixtures/') && !rel.split('/').some((part) => part.startsWith('.'));
}

/** The one non-JSON file allowed under fixtures/: the list of made-up points. It is still checked for addresses. */
export const FIXTURES_README = 'fixtures/README.md';

/** Problems with one fixture's text. An empty list means it passes. */
export function checkFixtureText(name: string, text: string): string[] {
  const problems: string[] = [];
  if (name === FIXTURES_README) {
    // Markdown, not JSON: skip the parse check only.
  } else if (!name.toLowerCase().endsWith('.json')) {
    problems.push(`${name}: fixtures must be .json files`);
  } else {
    try {
      JSON.parse(text);
    } catch (err) {
      problems.push(`${name}: does not parse as JSON (${(err as Error).message})`);
    }
  }
  const addresses = [...new Set(findAddresses(text))];
  if (addresses.length > 0) {
    // Report how many, not the addresses themselves, so the check never repeats them into a log.
    problems.push(`${name}: holds ${addresses.length} street address(es) other than the test address`);
  }
  return problems;
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    if (entry.startsWith('.')) return [];
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

export function checkAll(root: string = ROOT): string[] {
  return listFiles(join(root, 'fixtures')).flatMap((file) =>
    checkFixtureText(relative(root, file).split(sep).join('/'), readFileSync(file, 'utf8')),
  );
}

/** Pulls the saved file path from the hook payload. Kiro documents the path as part of the stdin context. */
export function pathFromHook(stdin: string, argv: string[]): string | undefined {
  const fromArgv = argv.find((a) => a && !a.startsWith('{{') && !a.startsWith('--'));
  if (fromArgv) return fromArgv;
  try {
    const payload = JSON.parse(stdin) as Record<string, unknown>;
    const input = (payload.tool_input ?? {}) as Record<string, unknown>;
    for (const v of [payload.file_path, payload.filePath, payload.path, payload.file, input.path, input.file_path]) {
      if (typeof v === 'string' && v) return v;
    }
  } catch {
    // No usable payload.
  }
  return undefined;
}

export function main(argv: string[], stdin: () => string, root: string = ROOT, tracePath?: string): number {
  let problems: string[];
  // Only the PostFileSave hook run (a single file) is traced; --all is a manual or test run.
  const input = argv.includes('--all') ? '' : stdin();
  const done = (did: string, code: number): number => {
    if (!argv.includes('--all')) trace(tracePath, 'fixture-check', input, `${did} (exit ${code})`);
    return code;
  };
  if (argv.includes('--all')) {
    problems = checkAll(root);
  } else {
    const path = pathFromHook(input, argv);
    if (!path) {
      process.stderr.write('check-fixture: no file path given\n');
      return done('no file path given', 1);
    }
    if (!isFixturePath(path, root)) return done('skipped: not under fixtures/', 0);
    const full = resolve(root, path);
    if (!existsSync(full)) return done('skipped: file no longer exists', 0);
    problems = checkFixtureText(relative(root, full).split(sep).join('/'), readFileSync(full, 'utf8'));
  }
  if (problems.length === 0) {
    process.stdout.write('fixtures ok\n');
    return done('checked: passed', 0);
  }
  process.stderr.write(problems.join('\n') + '\n');
  return done(`checked: ${problems.length} problem(s)`, 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const readStdin = (): string => {
    if (process.stdin.isTTY) return '';
    try {
      return readFileSync(0, 'utf8');
    } catch {
      return '';
    }
  };
  process.exitCode = main(process.argv.slice(2), readStdin, ROOT, DEFAULT_TRACE);
}
