// Route handlers for the server version (design section 11). Framework-free: plain request in, plain response out.
import type { Clock, Logger } from './deps.ts';
import { CLAIMS_PER_CLIENT, MAX_BODY_BYTES, RECORDS_PER_CLIENT, RECORDS_PER_INSTANCE, WINDOW_SECONDS, WORDS_PER_INSTANCE } from './limits.ts';
import { clientIp, clientKey, FixedWindowLimiter } from './limiter.ts';
import { ADDRESS_HELP, NOT_POST, SERVER_ERROR, tooManyFromClient, tooManyOnInstance } from './messages.ts';
import type { RecordsService } from './service.ts';

export interface PlainRequest {
  method: string;
  headers: Readonly<Record<string, string | undefined>>;
  bodyText: string;
}
export interface PlainResponse {
  status: number;
  json: unknown;
}

export interface Limiters {
  salt: Uint8Array;
  records: FixedWindowLimiter;
  claims: FixedWindowLimiter;
  instance: FixedWindowLimiter;
  /** 05:3.2: words requests that reach the model, all clients together. */
  words: FixedWindowLimiter;
  logger: Logger;
}

export function createLimiters(clock: Clock, salt: Uint8Array, logger: Logger): Limiters {
  const ms = WINDOW_SECONDS * 1000;
  return {
    salt,
    records: new FixedWindowLimiter(clock, RECORDS_PER_CLIENT, ms),
    claims: new FixedWindowLimiter(clock, CLAIMS_PER_CLIENT, ms),
    instance: new FixedWindowLimiter(clock, RECORDS_PER_INSTANCE, ms),
    words: new FixedWindowLimiter(clock, WORDS_PER_INSTANCE, ms),
    logger,
  };
}

/** A body that is a JSON object with exactly one string field `name`, within MAX_BODY_BYTES (01:1.3). */
export function oneStringField(bodyText: string, name: string): string | null {
  if (new TextEncoder().encode(bodyText).length > MAX_BODY_BYTES) return null;
  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return null;
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  const value = (body as Record<string, unknown>)[name];
  return keys.length === 1 && keys[0] === name && typeof value === 'string' ? value : null;
}

export async function handleRecordsRoute(svc: RecordsService, limits: Limiters, req: PlainRequest): Promise<PlainResponse> {
  if (req.method !== 'POST') return { status: 405, json: { message: NOT_POST } };
  const key = clientKey(clientIp(req.headers), limits.salt);
  const client = limits.records.hit(key);
  const instance = limits.instance.hit('instance');
  if (!client.allowed || !instance.allowed) {
    limits.logger.log({ source: 'records-route', kind: 'rate-limited' });
    const message = !client.allowed ? tooManyFromClient(client.retryAfterSeconds) : tooManyOnInstance(instance.allowed ? 1 : instance.retryAfterSeconds);
    return { status: 429, json: { message } };
  }
  const address = oneStringField(req.bodyText, 'address');
  if (address === null) return { status: 400, json: { message: ADDRESS_HELP } };
  try {
    return { status: 200, json: await svc.lookup(address) };
  } catch {
    limits.logger.log({ source: 'records-route', kind: 'error' });
    return { status: 500, json: { message: SERVER_ERROR } };
  }
}

export async function handleClaimsRoute(svc: RecordsService, limits: Limiters, req: PlainRequest): Promise<PlainResponse> {
  if (req.method !== 'POST') return { status: 405, json: { message: NOT_POST } };
  const hit = limits.claims.hit(clientKey(clientIp(req.headers), limits.salt));
  if (!hit.allowed) {
    limits.logger.log({ source: 'claims-route', kind: 'rate-limited' });
    return { status: 429, json: { message: tooManyFromClient(hit.retryAfterSeconds) } };
  }
  const zip5 = oneStringField(req.bodyText, 'zip5');
  if (zip5 === null || !/^\d{5}$/.test(zip5)) return { status: 400, json: { message: SERVER_ERROR } };
  try {
    return { status: 200, json: await svc.claims(zip5) };
  } catch {
    limits.logger.log({ source: 'claims-route', kind: 'error' });
    return { status: 500, json: { message: SERVER_ERROR } };
  }
}
