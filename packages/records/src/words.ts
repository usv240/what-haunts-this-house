// The words route: one voice line per ghost, written by the model (spec 06 requirement 7, design section 6).
// Spec 06 removed the model's rewording of record lines: record lines and the letter are always the templates.
import type { Logger } from './deps.ts';
import type { Limiters, PlainRequest, PlainResponse } from './handlers.ts';
import { clientIp, clientKey } from './limiter.ts';
import { NOT_POST, SERVER_ERROR, tooManyFromClient, tooManyOnInstance } from './messages.ts';
import type { RecordFields, RecordSourceId, Scope } from './types.ts';
import { checkVoice, voiceKeyFor } from './voice-check.ts';

/** 03:4.2: Claude Haiku 5.5, US inference profile, from the Amazon Bedrock model card read on Dec 3, 2026. */
export const DEFAULT_MODEL_ID = 'us.anthropic.claude-haiku-5-5';
export const WORDS_BUDGET_MS = 8_000;
/** 04:7.3: the most output tokens one model call may ask for. A reply cut short fails to parse, and the templates stay. */
export const MODEL_MAX_TOKENS = 1_000;
/** 05:3.1: the most findings one house can have: 18 hazards, the flood zone, radon and the service line. */
export const MAX_WORDS_ITEMS = 21;
/** 05:3.1: the fullest house sends about 7,000 bytes (packages/web/test/words-caps.test.ts). */
export const MAX_WORDS_BYTES = 8_192;

export interface ModelClient {
  converse(system: string, user: string, signal: AbortSignal): Promise<string>;
}

export interface WordsItem {
  id: string;
  source: RecordSourceId | 'letter';
  scope: Scope;
  /** The template line of the ghost's record, which the page shows beside the voice line. */
  line: string;
  record: RecordFields;
  /** 06:7.1: the ghost's fixed name, for example "The Shutter Puller". */
  name?: string;
}

export const WORDS_SYSTEM = [
  'You write short lines for the ghosts on a page about the public records for a US address. Each ghost stands for one record.',
  'For each item, write one sentence that the ghost says in the first person, in its own voice, under 90 characters.',
  'The page shows the record beside the line, so do not repeat it. No numbers, no digits, no number words and no dates.',
  "Name no hazard other than the ghost's own.",
  'For a ghost whose pipe material is not yet identified, never say lead.',
  'Never use the words safe, safely, safety, risk-free, no risk or your, and never say this house, this home or this building.',
  'Stay calm. No exclamation marks, no dashes other than hyphens, no emoji.',
  'Answer with one JSON object that maps each item id to its line, and nothing else.',
].join(' ');

/** 06:7.1: the model gets the ghost's id, its name and its record line. */
export function wordsPrompt(items: WordsItem[]): string {
  return JSON.stringify(items.map((i) => ({ id: i.id, ghost: i.name ?? '', record: i.line })));
}

/** Reads the first JSON object in the reply. Ids not asked for, and non-string values, are dropped. */
export function parseWords(reply: string, ids: ReadonlySet<string>): Record<string, string> {
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');
  if (start < 0 || end <= start) return {};
  let obj: unknown;
  try {
    obj = JSON.parse(reply.slice(start, end + 1));
  } catch {
    return {};
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) if (ids.has(k) && typeof v === 'string') out[k] = v;
  return out;
}
function isWordsItem(v: unknown): v is WordsItem {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.line !== 'string' || typeof o.source !== 'string' || typeof o.scope !== 'string') return false;
  if (typeof o.record !== 'object' || o.record === null || Array.isArray(o.record)) return false;
  if (o.name !== undefined && typeof o.name !== 'string') return false;
  return Object.values(o.record).every((x) => x === null || ['string', 'number', 'boolean'].includes(typeof x));
}

/** 06:7.1, 06:7.2: one voice line per ghost, each passed through the voice check. A failure gives `{}` (06:7.5). */
export async function voicesFor(model: ModelClient, items: WordsItem[], logger: Logger): Promise<Record<string, string>> {
  if (items.length === 0) return {};
  const signal = AbortSignal.timeout(WORDS_BUDGET_MS);
  let reply: string;
  try {
    reply = await model.converse(WORDS_SYSTEM, wordsPrompt(items), signal);
  } catch {
    logger.log({ source: 'records-route', kind: 'error' });
    return {};
  }
  const raw = parseWords(reply, new Set(items.map((i) => i.id)));
  const out: Record<string, string> = {};
  for (const i of items) {
    const text = raw[i.id];
    const key = voiceKeyFor(i);
    if (text !== undefined && key !== null && checkVoice(text, key)) out[i.id] = text.trim();
  }
  return out;
}
export async function handleWordsRoute(model: ModelClient, limits: Limiters, req: PlainRequest): Promise<PlainResponse> {
  if (req.method !== 'POST') return { status: 405, json: { message: NOT_POST } };
  const hit = limits.records.hit(clientKey(clientIp(req.headers), limits.salt));
  if (!hit.allowed) {
    limits.logger.log({ source: 'records-route', kind: 'rate-limited' });
    return { status: 429, json: { message: tooManyFromClient(hit.retryAfterSeconds) } };
  }
  if (new TextEncoder().encode(req.bodyText).length > MAX_WORDS_BYTES) return { status: 400, json: { message: SERVER_ERROR } };
  let body: unknown;
  try {
    body = JSON.parse(req.bodyText);
  } catch {
    return { status: 400, json: { message: SERVER_ERROR } };
  }
  const items = (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length > MAX_WORDS_ITEMS || !items.every(isWordsItem)) {
    return { status: 400, json: { message: SERVER_ERROR } };
  }
  if (items.length > 0) {
    // 05:3.2: counted only for a request that would reach the model, so a refused body uses none of it.
    const words = limits.words.hit('instance');
    if (!words.allowed) {
      limits.logger.log({ source: 'records-route', kind: 'rate-limited' });
      return { status: 429, json: { message: tooManyOnInstance(words.retryAfterSeconds) } };
    }
  }
  const voices = await voicesFor(model, items, limits.logger);
  return { status: 200, json: { items: items.filter((i) => voices[i.id] !== undefined).map((i) => ({ id: i.id, voice: voices[i.id]! })) } };
}
