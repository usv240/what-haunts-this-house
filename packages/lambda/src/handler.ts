// The server routes on AWS Lambda, behind a function URL (spec 04 requirement 6).
// Same handlers and the same per-process state as the Next.js routes in packages/web/app/api.
import {
  handleClaimsRoute,
  handleRecordsRoute,
  handleWordsRoute,
  type Limiters,
  type ModelClient,
  type PlainRequest,
  type PlainResponse,
  type RecordsService,
  SERVER_ERROR,
} from '@what-haunts/records';
import { server } from '../../web/src/server.ts';

/** The parts of a function URL event (payload format 2.0) that the routes read. */
export interface UrlEvent {
  rawPath?: string;
  headers?: Readonly<Record<string, string | undefined>>;
  body?: string | null;
  isBase64Encoded?: boolean;
  requestContext?: { http?: { method?: string; sourceIp?: string } };
}

export interface UrlResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface RouteState {
  svc: RecordsService;
  limits: Limiters;
  model: ModelClient;
}

export const NO_ROUTE = 'There is no route at this path. The routes are /api/records, /api/claims and /api/words.';

/**
 * 04:6.2: the client IP is the function URL's source IP, the address that opened the connection.
 * A visitor can write any X-Forwarded-For header, so the one sent is dropped. No other header is kept.
 */
export function toPlainRequest(event: UrlEvent): PlainRequest {
  const method = (event.requestContext?.http?.method ?? 'GET').toUpperCase();
  const ip = event.requestContext?.http?.sourceIp ?? '';
  const raw = event.body ?? '';
  const bodyText = method !== 'POST' ? '' : event.isBase64Encoded ? Buffer.from(raw, 'base64').toString('utf8') : raw;
  return { method, headers: ip === '' ? {} : { 'x-forwarded-for': ip }, bodyText };
}

function result(r: PlainResponse): UrlResult {
  // CORS headers come from the function URL configuration (04:7.4), so none are set here.
  return { statusCode: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(r.json) };
}

export async function route(state: RouteState, event: UrlEvent): Promise<UrlResult> {
  try {
    const req = toPlainRequest(event);
    switch (event.rawPath) {
      case '/api/records':
        return result(await handleRecordsRoute(state.svc, state.limits, req));
      case '/api/claims':
        return result(await handleClaimsRoute(state.svc, state.limits, req));
      case '/api/words':
        return result(await handleWordsRoute(state.model, state.limits, req));
      default:
        return result({ status: 404, json: { message: NO_ROUTE } });
    }
  } catch {
    return result({ status: 500, json: { message: SERVER_ERROR } });
  }
}

export function handler(event: UrlEvent): Promise<UrlResult> {
  return route(server(), event);
}
