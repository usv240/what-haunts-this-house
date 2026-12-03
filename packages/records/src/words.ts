// The words route: model text for the ghost lines and the letter opening (spec 03 requirement 4).
import type { Logger } from './deps.ts';
import type { Limiters, PlainRequest, PlainResponse } from './handlers.ts';
import { clientIp, clientKey } from './limiter.ts';
import { NOT_POST, SERVER_ERROR, tooManyFromClient, tooManyOnInstance } from './messages.ts';
import { chooseText } from './model-check.ts';
import type { RecordFields, RecordSourceId, Scope } from './types.ts';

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
  line: string;
  record: RecordFields;
}

export const WORDS_SYSTEM = [
  'You write for a page about public records for a US address.',
  'For each item, write one calm, plain sentence in everyday English that states what its record says, for someone about to buy or rent a home.',
  'Reword the template line. Do not copy it.',
  'Use only values that appear in the record. Do not add any number, date or fact.',
  'Keep the scope words of the template line, such as "this census tract", "this parish" or "in this ZIP code".',
  'Never use the words safe, safely, safety, risk-free or no risk. No exclamation marks, no dashes other than hyphens, no emoji.',
  'Answer with one JSON object that maps each item id to its sentence, and nothing else.',
].join(' ');

export function wordsPrompt(items: WordsItem[]): string {
  return JSON.stringify(items.map((i) => ({ id: i.id, template: i.line, record: i.record })));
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
  return Object.values(o.record).every((x) => x === null || ['string', 'number', 'boolean'].includes(typeof x));
}

/** Model text for each item, each passed through the model check. A failure gives `{ words: {} }` (03:4.5). */
export async function wordsFor(model: ModelClient, items: WordsItem[], logger: Logger): Promise<Record<string, string>> {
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
    if (text === undefined) continue;
    const chosen = chooseText(text, i.line, i.record, i.scope, i.source);
    if (chosen !== i.line) out[i.id] = chosen;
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
  return { status: 200, json: { words: await wordsFor(model, items, limits.logger) } };
}
