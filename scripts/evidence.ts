// Evidence log command line.
//   node scripts/evidence.ts task     Log a completed spec task. Run by the PostTaskExec hook; reads hook JSON on stdin.
//   node scripts/evidence.ts verify   Check the hash chain.
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { appendEntry, verifyFile } from './lib/evidence-log.ts';
import { DEFAULT_TRACE, trace } from './lib/trace.ts';

export const DEFAULT_LOG = fileURLToPath(new URL('../.kiro/EVIDENCE.md', import.meta.url));

const TASK_KEYS = /^(spec(_?name)?|task(_?(id|name|title|description|text))?|title|name|id)$/i;

/**
 * Builds the detail line from the hook payload. Kiro's PostTaskExec payload, as seen in the
 * sister repo, carries spec_name, task_name and task_success. Other shapes fall back to a
 * search for task and spec fields by name, and otherwise list the keys only.
 */
export function describeTask(stdin: string): string {
  let payload: unknown;
  try {
    payload = stdin.trim() ? JSON.parse(stdin) : undefined;
  } catch {
    return 'spec task completed; hook payload was not JSON';
  }
  if (payload === null || typeof payload !== 'object') return 'spec task completed; no hook payload';
  const p = payload as Record<string, unknown>;
  if (typeof p.spec_name === 'string' || typeof p.task_name === 'string') {
    const parts = [`spec=${String(p.spec_name ?? 'unknown')}`, `task=${String(p.task_name ?? 'unknown')}`];
    if (typeof p.task_success === 'boolean') parts.push(`success=${p.task_success}`);
    return parts.join(' ');
  }
  const found: string[] = [];
  const walk = (value: unknown, path: string, depth: number): void => {
    if (depth > 3 || value === null || typeof value !== 'object') return;
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      const here = path ? `${path}.${key}` : key;
      if ((typeof v === 'string' || typeof v === 'number') && TASK_KEYS.test(key) && /task|spec/i.test(here)) {
        found.push(`${here}=${String(v)}`);
      } else {
        walk(v, here, depth + 1);
      }
    }
  };
  walk(payload, '', 0);
  if (found.length > 0) return found.join(' ');
  return `spec task completed; payload keys: ${Object.keys(payload).join(', ') || 'none'}`;
}

function readStdin(): string {
  if (process.stdin.isTTY) return '';
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

export function main(argv: string[], stdin: () => string, logPath: string, tracePath?: string): number {
  const command = argv[0];
  if (command === 'verify') {
    const result = verifyFile(logPath);
    if (!result.ok) {
      process.stderr.write(`evidence log broken: ${result.error}\n`);
      return 1;
    }
    process.stdout.write(`evidence log ok: ${result.entries.length} entries\n`);
    return 0;
  }
  if (command === 'task') {
    const input = stdin();
    try {
      const entry = appendEntry(logPath, { via: 'hook', event: 'spec task completed', detail: describeTask(input) });
      trace(tracePath, 'evidence-task-log', input, `wrote evidence entry ${entry.seq}`);
      process.stdout.write(`evidence entry ${entry.seq} written\n`);
      return 0;
    } catch (err) {
      trace(tracePath, 'evidence-task-log', input, 'failed: evidence entry not written');
      process.stderr.write(`${(err as Error).message}\n`);
      return 1;
    }
  }
  process.stderr.write('usage: node scripts/evidence.ts task|verify\n');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), readStdin, DEFAULT_LOG, DEFAULT_TRACE);
}
