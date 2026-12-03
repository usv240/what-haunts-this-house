// Spec 05: run records are written from the run's own stream-json events, with private values removed.
import { describe, expect, it } from 'vitest';
import { redact, toMarkdown } from './run-record.ts';

const ev = (update: Record<string, unknown>) => JSON.stringify({ type: 'sessionUpdate', data: { sessionId: 's1', update } });

const stream = [
  JSON.stringify({ type: 'runStarted', data: { payloadSchema: 'acp', acpProtocolVersion: 1, engine: 'v3' } }),
  ev({ sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: 'thinking' } }),
  ev({ sessionUpdate: 'tool_call', toolCallId: 't1', title: '@haunted-records/claims_count', rawInput: { zip5: '70112' } }),
  ev({ sessionUpdate: 'tool_call_update', toolCallId: 't1', status: 'completed', content: [{ type: 'content', content: { type: 'text', text: '{"claims":1183}' } }] }),
  ev({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Hello ' } }),
  JSON.stringify({ type: 'runFinished', data: { sessionId: 's1', status: 'success', stopReason: 'end_turn', finalText: 'Done. Account 123456789012, mail a.b@example.com, C:\\Users\\someone\\x' } }),
].join('\n');

describe('run records', () => {
  it('05:2.9 lists each tool call with its input, status and output, then the final answer', () => {
    const md = toMarkdown(stream, { title: 'Test run', date: '2026-12-03', command: 'kiro-cli chat', prompt: 'Ask.' });
    expect(md).toContain('# Test run');
    expect(md).toContain('Engine: v3');
    expect(md).toContain('### 1. @haunted-records/claims_count');
    expect(md).toContain('"zip5": "70112"');
    expect(md).toContain('Status: completed');
    expect(md).toContain('{"claims":1183}');
    expect(md).toContain('## Final answer');
    expect(md).not.toContain('thinking');
  });

  it('H8 removes account ids, email addresses, home folder names, access keys and IP addresses', () => {
    const out = redact('123456789012 a.b@example.com C:\\Users\\someone\\x /Users/someone/y AKIAABCDEFGHIJKLMNOP 203.0.113.9 version 1.2.3');
    expect(out).not.toMatch(/123456789012|a\.b@example\.com|someone|AKIAABCDEFGHIJKLMNOP|203\.0\.113\.9/);
    expect(out).toContain('version 1.2.3');
    expect(redact('a \u2014 b \u2013 c \u{1F47B}')).toBe('a - b - c ');
  });
});
