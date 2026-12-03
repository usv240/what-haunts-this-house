// Server version only: one records service, limiters and model client per process (spec 01 task 14.2).
import { BedrockRuntimeClient, ConverseCommand, type ConverseCommandInput } from '@aws-sdk/client-bedrock-runtime';
import {
  consoleLogger,
  createLimiters,
  createRecordsService,
  DEFAULT_MODEL_ID,
  fetchHttpClient,
  type Limiters,
  MemoryCache,
  MODEL_MAX_TOKENS,
  type ModelClient,
  type PlainRequest,
  type PlainResponse,
  realClock,
  type RecordsService,
  SALT_BYTES,
  USER_AGENT,
} from '@what-haunts/records';

let state: { svc: RecordsService; limits: Limiters; model: ModelClient } | null = null;

/** One Converse request, with the output cap of 04:7.3. No temperature: Claude Haiku 5.5 answers HTTP 400 when one is set. */
export function converseInput(modelId: string, system: string, user: string): ConverseCommandInput {
  return {
    modelId,
    system: [{ text: system }],
    messages: [{ role: 'user', content: [{ text: user }] }],
    inferenceConfig: { maxTokens: MODEL_MAX_TOKENS },
  };
}

export function bedrockModel(region: string, modelId: string): ModelClient {
  const client = new BedrockRuntimeClient({ region });
  return {
    async converse(system, user, signal) {
      const out = await client.send(new ConverseCommand(converseInput(modelId, system, user)), { abortSignal: signal });
      return (out.output?.message?.content ?? []).map((c) => ('text' in c && typeof c.text === 'string' ? c.text : '')).join('');
    },
  };
}

export function server(): { svc: RecordsService; limits: Limiters; model: ModelClient } {
  if (state) return state;
  const salt = new Uint8Array(SALT_BYTES);
  globalThis.crypto.getRandomValues(salt);
  const svc = createRecordsService({ clock: realClock, http: fetchHttpClient({ userAgent: USER_AGENT }), logger: consoleLogger, cache: new MemoryCache(realClock) });
  const model = bedrockModel(process.env.WHTH_BEDROCK_REGION ?? 'us-east-1', process.env.WHTH_MODEL_ID ?? DEFAULT_MODEL_ID);
  state = { svc, limits: createLimiters(realClock, salt, consoleLogger), model };
  return state;
}

export async function toPlainRequest(request: Request): Promise<PlainRequest> {
  const headers: Record<string, string> = {};
  request.headers.forEach((v, k) => {
    if (k === 'x-forwarded-for') headers[k] = v;
  });
  return { method: request.method, headers, bodyText: request.method === 'POST' ? await request.text() : '' };
}

export function toResponse(r: PlainResponse): Response {
  return Response.json(r.json, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
}
