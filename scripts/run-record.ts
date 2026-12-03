// Turns a `kiro-cli chat --output-format stream-json` run into a Markdown run record (spec 05).
// Usage: node scripts/run-record.ts <run.jsonl> <out.md> --title "..." --command "..." --prompt-file <file> [--date YYYY-MM-DD]
// Every value passes through redact() first: no account id, email address, home folder name, key or IP address is written.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MAX_CHARS = 2_500;

export function redact(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email removed]')
    .replace(/\b\d{12}\b/g, '[account id removed]')
    .replace(/([A-Za-z]:\\{1,2}Users\\{1,2})[^\\"\s]+/gi, '$1[user]')
    .replace(/(\/(?:Users|home)\/)[^/"\s]+/g, '$1[user]')
    .replace(/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, '[key removed]')
    .replace(/\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g, '[ip removed]')
    // copy.md: no Unicode dashes and no emoji in the repository, quoted tool output included.
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '');
}

function clip(s: string): string {
  return s.length <= MAX_CHARS ? s : `${s.slice(0, MAX_CHARS)}\n[${s.length - MAX_CHARS} more characters not shown]`;
}

interface Call {
  title: string;
  input: unknown;
  status: string;
  output: string;
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .map((c: any) => (typeof c?.content?.text === 'string' ? c.content.text : typeof c?.text === 'string' ? c.text : ''))
    .join('\n');
}

export interface RecordMeta {
  title: string;
  date: string;
  command: string;
  prompt: string;
}

export function toMarkdown(jsonl: string, meta: RecordMeta): string {
  const calls = new Map<string, Call>();
  let engine = '';
  let finalText = '';
  let status = '';
  let message = '';
  for (const line of jsonl.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let ev: any;
    try {
      ev = JSON.parse(line);
    } catch {
      continue;
    }
    if (ev.type === 'runStarted') engine = String(ev.data?.engine ?? '');
    if (ev.type === 'runFinished') {
      finalText = String(ev.data?.finalText ?? '');
      status = `${ev.data?.status ?? ''}, ${ev.data?.stopReason ?? ''}`;
    }
    if (ev.type !== 'sessionUpdate') continue;
    const u = ev.data?.update ?? {};
    if (u.sessionUpdate === 'agent_message_chunk' && typeof u.content?.text === 'string') message += u.content.text;
    if (u.sessionUpdate === 'tool_call' || u.sessionUpdate === 'tool_call_update') {
      const id = String(u.toolCallId ?? '');
      const c = calls.get(id) ?? { title: '', input: undefined, status: '', output: '' };
      if (typeof u.title === 'string' && u.title) c.title = u.title;
      if (u.rawInput !== undefined) c.input = u.rawInput;
      if (typeof u.status === 'string') c.status = u.status;
      const out = textOf(u.content);
      if (out) c.output = out;
      calls.set(id, c);
    }
  }
  const parts: string[] = [
    `# ${meta.title}`,
    '',
    `Date: ${meta.date}. Engine: ${engine || 'not stated'}. Run status: ${status || 'not stated'}.`,
    '',
    'Written by scripts/run-record.ts from the run\'s own `--output-format stream-json` events. Account ids, email addresses, home folder names, keys and IP addresses are removed. Long tool outputs are cut at 2,500 characters.',
    '',
    '## Command',
    '',
    '```',
    meta.command,
    '```',
    '',
    '## Prompt',
    '',
    meta.prompt.trim(),
    '',
    `## Tool calls (${calls.size})`,
    '',
  ];
  let n = 0;
  for (const c of calls.values()) {
    n++;
    parts.push(`### ${n}. ${c.title || 'tool'}`, '', `Status: ${c.status || 'not stated'}`, '', 'Input:', '', '```json', clip(JSON.stringify(c.input ?? null, null, 2)), '```', '');
    if (c.title === 'Tool Load') parts.push('Output: the tool schema, not shown.', '');
    else if (c.output) parts.push('Output:', '', '```', clip(c.output), '```', '');
  }
  parts.push('## Final answer', '', (finalText || message).trim(), '');
  return redact(parts.join('\n'));
}

/** Reads a run file. PowerShell 5 redirection writes UTF-16 with a byte order mark, so both encodings are read. */
export function readRun(path: string): string {
  const buf = readFileSync(path);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  return buf.toString('utf8');
}

function arg(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) {
    process.stderr.write('usage: node scripts/run-record.ts <run.jsonl> <out.md> --title ... --command ... --prompt-file ...\n');
    process.exit(2);
  }
  const promptFile = arg(process.argv, '--prompt-file');
  const md = toMarkdown(readRun(input), {
    title: arg(process.argv, '--title') ?? 'Kiro run',
    date: arg(process.argv, '--date') ?? new Date().toISOString().slice(0, 10),
    command: arg(process.argv, '--command') ?? 'kiro-cli chat --no-interactive --output-format stream-json',
    prompt: promptFile ? readFileSync(promptFile, 'utf8') : '',
  });
  writeFileSync(output, md, 'utf8');
  process.stdout.write(`Wrote ${output}\n`);
}
