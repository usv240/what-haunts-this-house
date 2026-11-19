// PreToolUse guard: blocks agent file and shell tools from touching .kiro/EVIDENCE.md directly.
// Exit 2 blocks the tool call and sends stderr to the agent. Exit 0 allows it.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DEFAULT_TRACE, trace } from './lib/trace.ts';

const PATH_KEYS = /^(path|targetfile|sourcepath|destinationpath|file|filepath|file_path|cwd)$/i;
const COMMAND_KEYS = /^(command|cmd|script)$/i;
const SHELL_TOOLS = /^(execute_pwsh|execute_bash|control_pwsh_process|shell)$/i;

export type Decision = { allow: true } | { allow: false; reason: string };

function normalize(s: string): string {
  return s.replace(/\\/g, '/').toLowerCase();
}

function strings(value: unknown, keyTest: RegExp, out: string[] = [], depth = 0): string[] {
  if (depth > 4 || value === null || typeof value !== 'object') return out;
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string' && keyTest.test(key)) out.push(normalize(v));
    else strings(v, keyTest, out, depth + 1);
  }
  return out;
}

const LOG_NAME = 'evidence.md';
const BLOCK =
  '.kiro/EVIDENCE.md is append-only and written only by scripts/evidence.ts through its hook and the ' +
  'Vitest evidence reporter. Do not edit, move, delete or write it directly. To check it, run: npm run evidence:verify';

export function decide(toolName: string, toolInput: unknown): Decision {
  if (SHELL_TOOLS.test(toolName)) {
    for (const command of strings(toolInput, COMMAND_KEYS)) {
      if (command.includes(LOG_NAME)) return { allow: false, reason: BLOCK };
      // Only the hook may append; verifying is fine.
      if (/evidence(\.ts)?["']?\s+task\b/.test(command)) return { allow: false, reason: BLOCK };
    }
    return { allow: true };
  }
  for (const p of strings(toolInput, PATH_KEYS)) {
    if (p.endsWith(LOG_NAME) || p.includes(LOG_NAME + '.lock')) return { allow: false, reason: BLOCK };
  }
  return { allow: true };
}

/** Returns the exit code. Unreadable input is allowed with a warning (exit 1), so a payload change cannot lock every tool. */
export function main(stdin: string, tracePath?: string): number {
  let payload: { tool_name?: unknown; tool_input?: unknown };
  try {
    payload = JSON.parse(stdin);
  } catch {
    trace(tracePath, 'guard-evidence-log', stdin, 'not checked: payload was not JSON (exit 1)');
    process.stderr.write('guard-evidence: hook payload was not JSON; not checked\n');
    return 1;
  }
  const decision = decide(String(payload?.tool_name ?? ''), payload?.tool_input);
  if (decision.allow) {
    trace(tracePath, 'guard-evidence-log', stdin, 'allowed (exit 0)');
    return 0;
  }
  trace(tracePath, 'guard-evidence-log', stdin, 'blocked (exit 2)');
  process.stderr.write(decision.reason + '\n');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let input = '';
  try {
    input = readFileSync(0, 'utf8');
  } catch {
    input = '';
  }
  process.exitCode = main(input, DEFAULT_TRACE);
}
