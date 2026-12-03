// Spec 05 task 2.1: the worst-case hour of the public function (05:3.4), from the named limits and the template.
import { readFileSync } from 'node:fs';
import { MAX_WORDS_BYTES, MAX_WORDS_ITEMS, MODEL_MAX_TOKENS, WORDS_SYSTEM } from '@what-haunts/records';
import { describe, expect, it } from 'vitest';
import { BEFORE_WORDS_CALLS_PER_SECOND, MEASURED_INVOCATIONS_PER_SECOND, PRICES, worstHour } from '../src/cost.ts';

const t = JSON.parse(readFileSync(new URL('../../../infra/template.json', import.meta.url), 'utf8')) as {
  Resources: Record<string, { Type: string; Properties: Record<string, any> }>;
};
const fn = Object.values(t.Resources).find((r) => r.Type === 'AWS::Serverless::Function')!.Properties;

describe('worst-case hour', () => {
  const hour = worstHour({ concurrency: fn.ReservedConcurrentExecutions, memoryMb: fn.MemorySize });

  it('05:3.4 reads the concurrency and memory from infra/template.json', () => {
    expect(hour.inputs).toMatchObject({ concurrency: 2, memoryMb: 512 });
  });

  it('05:3.4 bounds the input tokens of one call by the system prompt and the body cap', () => {
    expect(hour.inputTokensPerCall).toBe(new TextEncoder().encode(WORDS_SYSTEM).length + MAX_WORDS_BYTES + 4 * MAX_WORDS_ITEMS);
    expect(hour.outputTokensPerCall).toBe(MODEL_MAX_TOKENS);
  });

  it('05:3.4 the worst-case hour is under 0.50 US dollars', () => {
    expect(hour.parts.bedrock).toBeGreaterThan(0);
    expect(hour.parts.compute).toBeCloseTo(2 * 3600 * 0.5 * PRICES.lambdaGbSecondArm, 6);
    expect(hour.parts.requests).toBeCloseTo(MEASURED_INVOCATIONS_PER_SECOND * 3600 * PRICES.lambdaRequest, 6);
    expect(hour.total).toBeLessThan(0.5);
  });

  it('05:3.4 the old limits allowed about 30 US dollars an hour from Bedrock alone', () => {
    const before = worstHour({ concurrency: 2, memoryMb: 512, before: true });
    expect(BEFORE_WORDS_CALLS_PER_SECOND).toBe(2);
    expect(before.parts.bedrock).toBeGreaterThan(25);
    expect(before.total).toBeGreaterThan(hour.total * 50);
  });
});
