import fc from 'fast-check';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decide, main } from './guard-evidence.ts';

beforeEach(() => {
  vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});
afterEach(() => vi.restoreAllMocks());

const blocked = (tool: string, input: unknown) => expect(decide(tool, input).allow).toBe(false);
const allowed = (tool: string, input: unknown) => expect(decide(tool, input).allow).toBe(true);

describe('guard-evidence', () => {
  it('blocks file tools that target the evidence log', () => {
    blocked('fs_write', { path: '.kiro/EVIDENCE.md', text: 'x' });
    blocked('fs_append', { path: 'C:\\Hackathons\\repo\\.kiro\\EVIDENCE.md', text: 'x' });
    blocked('str_replace', { path: '.kiro/evidence.md', oldStr: 'a', newStr: 'b' });
    blocked('delete_file', { targetFile: '.kiro/EVIDENCE.md', explanation: 'x' });
    blocked('smart_relocate', { sourcePath: 'notes.md', destinationPath: '.kiro/EVIDENCE.md' });
    blocked('fs_write', { path: '.kiro/EVIDENCE.md.lock', text: '' });
  });

  it('blocks shell commands that name the log or run the hook append', () => {
    blocked('execute_pwsh', { command: 'Set-Content .kiro\\EVIDENCE.md ""' });
    blocked('execute_pwsh', { command: 'Remove-Item .kiro/evidence.md' });
    blocked('execute_bash', { command: 'echo x >> .kiro/EVIDENCE.md' });
    blocked('execute_pwsh', { command: 'echo {} | node scripts/evidence.ts task' });
    blocked('control_pwsh_process', { action: 'start', command: 'node scripts\\evidence.ts task' });
  });

  it('allows other files, file content that mentions the log, and verifying', () => {
    allowed('fs_write', { path: 'README.md', text: 'See .kiro/EVIDENCE.md for the log.' });
    allowed('str_replace', { path: '.kiro/steering/testing.md', oldStr: 'a', newStr: 'EVIDENCE.md' });
    allowed('execute_pwsh', { command: 'npm run evidence:verify' });
    allowed('execute_pwsh', { command: 'node scripts/evidence.ts verify' });
    allowed('execute_pwsh', { command: 'npm test' });
  });

  it('any path to evidence.md, in any case or separator style, is blocked', () => {
    fc.assert(
      fc.property(
        fc.array(fc.stringMatching(/^[A-Za-z0-9 _-]{1,8}$/), { maxLength: 4 }),
        fc.constantFrom('/', '\\'),
        fc.constantFrom('EVIDENCE.md', 'evidence.md', 'Evidence.MD'),
        (dirs, sepChar, name) => {
          blocked('fs_write', { path: [...dirs, '.kiro', name].join(sepChar), text: '' });
        },
      ),
    );
  });

  it('any file path without evidence.md is allowed', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Za-z0-9/._-]{1,40}$/).filter((p) => !p.toLowerCase().includes('evidence.md')),
        (p) => {
          allowed('fs_write', { path: p, text: '' });
        },
      ),
    );
  });

  it('traces each decision with the input keys only', () => {
    const dir = mkdtempSync(join(tmpdir(), 'guard-trace-'));
    try {
      const tracePath = join(dir, 'trace.log');
      const base = { cwd: 'C:/x', hook_event_name: 'PreToolUse', session_id: 's', tool_name: 'fs_write' };
      main(JSON.stringify({ ...base, tool_input: { path: '.kiro/EVIDENCE.md' } }), tracePath);
      main(JSON.stringify({ ...base, tool_input: { path: 'notes-private.md' } }), tracePath);
      main('nope', tracePath);
      const lines = readFileSync(tracePath, 'utf8').trim().split('\n');
      expect(lines.map((l) => l.split('\t').slice(1).join('\t'))).toEqual([
        'hook=guard-evidence-log\tkeys=cwd,hook_event_name,session_id,tool_name,tool_input\tdid=blocked (exit 2)',
        'hook=guard-evidence-log\tkeys=cwd,hook_event_name,session_id,tool_name,tool_input\tdid=allowed (exit 0)',
        'hook=guard-evidence-log\tkeys=(not json)\tdid=not checked: payload was not JSON (exit 1)',
      ]);
      expect(lines.join()).not.toMatch(/notes-private|fs_write|EVIDENCE/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exits 2 to block, 0 to allow and 1 on an unreadable payload', () => {
    expect(main(JSON.stringify({ tool_name: 'fs_write', tool_input: { path: '.kiro/EVIDENCE.md' } }))).toBe(2);
    expect(main(JSON.stringify({ tool_name: 'fs_write', tool_input: { path: 'a.ts' } }))).toBe(0);
    expect(main('nope')).toBe(1);
  });
});
