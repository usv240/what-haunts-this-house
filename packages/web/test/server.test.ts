// Spec 01 tasks 14.1, 14.2 and 16.3: the Next adapters, the route files and the browser build.
import { readFileSync } from 'node:fs';
import { MODEL_MAX_TOKENS, NOT_POST, WORDS_SYSTEM } from '@what-haunts/records';
import { describe, expect, it } from 'vitest';
import * as claims from '../app/api/claims/route.server.ts';
import * as records from '../app/api/records/route.server.ts';
import * as words from '../app/api/words/route.server.ts';
import { converseInput, toPlainRequest, toResponse } from '../src/server.ts';

describe('adapters', () => {
  it('01:16.4 toPlainRequest keeps only X-Forwarded-For; toResponse sets no cookie', async () => {
    const req = new Request('https://example.org/api/records', {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.1', cookie: 'a=b', 'content-type': 'application/json' },
      body: '{"address":"x"}',
    });
    const plain = await toPlainRequest(req);
    expect(plain).toEqual({ method: 'POST', headers: { 'x-forwarded-for': '198.51.100.1' }, bodyText: '{"address":"x"}' });
    const res = toResponse({ status: 400, json: { message: 'm' } });
    expect(res.status).toBe(400);
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('model call', () => {
  it('04:7.3 each model call asks for at most MODEL_MAX_TOKENS, 1000 output tokens', () => {
    expect(MODEL_MAX_TOKENS).toBe(1000);
    const input = converseInput('us.anthropic.claude-haiku-5-5', 'system', 'user');
    expect(input.inferenceConfig?.maxTokens).toBe(MODEL_MAX_TOKENS);
  });
  it('04:6.6 the request sets no temperature, which Claude Haiku 5.5 refuses with HTTP 400', () => {
    const input = converseInput('us.anthropic.claude-haiku-5-5', 'system', 'user');
    expect(input.inferenceConfig).toEqual({ maxTokens: MODEL_MAX_TOKENS });
    expect(input.modelId).toBe('us.anthropic.claude-haiku-5-5');
  });
});

describe('model prompt', () => {
  // Spec 06 requirement 7 replaced the rewording of 04:6.6 with one voice line per ghost (packages/records/test/voice-check.test.ts).
  it('04:6.6 06:7.1 asks for a voice line beside the record, not a copy of it', () => {
    expect(WORDS_SYSTEM).toContain('so do not repeat it');
    expect(WORDS_SYSTEM).not.toContain('Reword the template line');
  });
});

describe('route files', () => {
  it('01:13.1 a GET on each route gives 405 and calls no source', async () => {
    for (const r of [records, claims, words]) {
      const res = await r.GET(new Request('https://example.org/api/x'));
      expect(res.status).toBe(405);
      expect(await res.json()).toEqual({ message: NOT_POST });
    }
  });
  it('01:10.11 the claims route reads zip5 from the body only', async () => {
    const res = await claims.POST(new Request('https://example.org/api/claims?zip5=70112', { method: 'POST', body: '{}' }));
    expect(res.status).toBe(400);
  });
});

describe('browser build', () => {
  it('01:18.1 the browser modules import nothing from node:', () => {
    for (const f of ['../src/clients.ts', '../src/direct/http.ts', '../src/direct/jsonp.ts', '../src/samples.ts', '../src/App.tsx', '../../records/src/service.ts', '../../records/src/cache.ts', '../../records/src/http.ts']) {
      expect(readFileSync(new URL(f, import.meta.url), 'utf8')).not.toMatch(/from 'node:/);
    }
  });
});
