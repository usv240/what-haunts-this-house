import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeTask, main } from './evidence.ts';

let dir: string;
let log: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'evidence-cli-'));
  log = join(dir, 'EVIDENCE.md');
  vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe('describeTask', () => {
  it('picks task and spec fields from the hook payload', () => {
    const payload = JSON.stringify({
      hook_event_name: 'PostTaskExec',
      session_id: 's1',
      spec: '01-address-to-records',
      task: { id: '2.1', name: 'Normalize sl_category' },
    });
    expect(describeTask(payload)).toBe('spec=01-address-to-records task.id=2.1 task.name=Normalize sl_category');
  });

  it('lists only the keys when it finds no task fields', () => {
    expect(describeTask('{"hook_event_name":"PostTaskExec","cwd":"C:/x"}')).toBe(
      'spec task completed; payload keys: hook_event_name, cwd',
    );
  });

  it('handles an empty or non-JSON payload', () => {
    expect(describeTask('')).toBe('spec task completed; no hook payload');
    expect(describeTask('not json')).toBe('spec task completed; hook payload was not JSON');
  });
});

describe('evidence command', () => {
  it('task appends a hook entry and verify accepts it', () => {
    expect(main(['task'], () => '{"taskId":"1.1"}', log)).toBe(0);
    expect(readFileSync(log, 'utf8')).toContain('- via: hook\n- event: spec task completed\n- detail: taskId=1.1\n');
    expect(main(['verify'], () => '', log)).toBe(0);
  });

  it('verify fails on a tampered log and task refuses to append to it', () => {
    main(['task'], () => '{"taskId":"1.1"}', log);
    writeFileSync(log, readFileSync(log, 'utf8').replace('taskId=1.1', 'taskId=9.9'));
    expect(main(['verify'], () => '', log)).toBe(1);
    expect(main(['task'], () => '{"taskId":"1.2"}', log)).toBe(1);
  });

  it('rejects an unknown command', () => {
    expect(main(['append'], () => '', log)).toBe(2);
  });
});
