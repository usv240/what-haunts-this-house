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

  it('reads the Kiro PostTaskExec fields spec_name, task_name and task_success', () => {
    const payload = JSON.stringify({
      cwd: 'C:/repo',
      hook_event_name: 'PostTaskExec',
      session_id: 's1',
      spec_name: '01-address-to-records',
      task_name: '2.1 Normalize sl_category',
      task_success: true,
    });
    expect(describeTask(payload)).toBe('spec=01-address-to-records task=2.1 Normalize sl_category success=true');
    expect(describeTask('{"spec_name":"01","task_name":"3","task_success":false}')).toBe('spec=01 task=3 success=false');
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

  it('traces each task run with the input keys and the outcome, never the values', () => {
    const tracePath = join(dir, 'trace.log');
    const input = '{"cwd":"C:/secret-dir","hook_event_name":"PostTaskExec","spec_name":"01","task_name":"1.1","task_success":true}';
    main(['task'], () => input, log, tracePath);
    writeFileSync(log, 'broken');
    main(['task'], () => input, log, tracePath);
    const lines = readFileSync(tracePath, 'utf8').trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(
      /^\S+\thook=evidence-task-log\tkeys=cwd,hook_event_name,spec_name,task_name,task_success\tdid=wrote evidence entry 1$/,
    );
    expect(lines[1]).toMatch(/did=failed: evidence entry not written$/);
    expect(lines.join()).not.toContain('secret-dir');
  });
});
