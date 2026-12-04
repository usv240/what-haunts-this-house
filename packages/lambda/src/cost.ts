// The worst-case hour of the public function (spec 05 requirement 3, design section 6).
// Not part of the bundle: only packages/lambda/test/cost.test.ts imports it.
import { MAX_WORDS_BYTES, MAX_WORDS_ITEMS, MODEL_MAX_TOKENS, WORDS_SYSTEM } from '@what-haunts/records';
import { WINDOW_SECONDS, WORDS_PER_INSTANCE } from '../../records/src/limits.ts';

/**
 * US dollars. Lambda prices: the AWS Price List API, service AWSLambda, us-east-1, usage types
 * Lambda-GB-Second-ARM (tier 1) and Request-ARM, read through the AWS MCP server on Dec 3, 2026.
 * Haiku 5.5: third-party listings for the US inference profile (the Price List API has no entry for it on Dec 3, 2026).
 * CloudWatch Logs ingestion and data out: the AWS pricing pages for us-east-1.
 */
export const PRICES = {
  lambdaGbSecondArm: 0.0000133334,
  lambdaRequest: 0.0000002,
  haikuInputPerToken: 0.11 / 1_000_000,
  haikuOutputPerToken: 0.55 / 1_000_000,
  logsPerGb: 0.5,
  dataOutPerGb: 0.09,
} as const;

/**
 * Invocations a second the function reached under a burst on Dec 3, 2026: 162 with 120 parallel connections and
 * 144 with 300, the rest throttled by reserved concurrency. Rounded up.
 */
export const MEASURED_INVOCATIONS_PER_SECOND = 200;
/** Before spec 05 the words route had no instance limit: about one model call a second per instance. */
export const BEFORE_WORDS_CALLS_PER_SECOND = 2;
/** One refused POST writes one JSON line of about 200 bytes. Platform lines are dropped (05:3.5). */
export const LOG_BYTES_PER_INVOCATION = 200;
/** Before: start, end and report lines, about 400 bytes. */
export const BEFORE_LOG_BYTES_PER_INVOCATION = 400;
/** The largest reply body: a records bundle of about 10 kB, at most 120 a minute per instance. */
export const RECORDS_REPLY_BYTES = 10_000;
export const RECORDS_PER_HOUR_PER_INSTANCE = 120 * 60;

export interface HourInputs {
  concurrency: number;
  memoryMb: number;
  before?: boolean;
}

export interface WorstHour {
  inputs: HourInputs;
  inputTokensPerCall: number;
  outputTokensPerCall: number;
  modelCallsPerHour: number;
  parts: { bedrock: number; compute: number; requests: number; logs: number; dataOut: number };
  total: number;
}

const HOUR = 3_600;
const GB = 1_000_000_000;

export function worstHour(inputs: HourInputs): WorstHour {
  const before = inputs.before === true;
  // One token per byte at most. The prompt sends each item's id, ghost name and record line under shorter keys than the body, plus a few bytes per item.
  const inputTokensPerCall = new TextEncoder().encode(WORDS_SYSTEM).length + (before ? 32_768 : MAX_WORDS_BYTES) + 4 * (before ? 40 : MAX_WORDS_ITEMS);
  const outputTokensPerCall = MODEL_MAX_TOKENS;
  const modelCallsPerHour = before ? BEFORE_WORDS_CALLS_PER_SECOND * HOUR : inputs.concurrency * WORDS_PER_INSTANCE * (HOUR / WINDOW_SECONDS);
  const bedrock = modelCallsPerHour * (inputTokensPerCall * PRICES.haikuInputPerToken + outputTokensPerCall * PRICES.haikuOutputPerToken);
  const compute = inputs.concurrency * HOUR * (inputs.memoryMb / 1024) * PRICES.lambdaGbSecondArm;
  const invocations = MEASURED_INVOCATIONS_PER_SECOND * HOUR;
  const requests = invocations * PRICES.lambdaRequest;
  const logs = ((invocations * (before ? BEFORE_LOG_BYTES_PER_INVOCATION : LOG_BYTES_PER_INVOCATION)) / GB) * PRICES.logsPerGb;
  const dataOut = ((inputs.concurrency * RECORDS_PER_HOUR_PER_INSTANCE * RECORDS_REPLY_BYTES) / GB) * PRICES.dataOutPerGb;
  const parts = { bedrock, compute, requests, logs, dataOut };
  return { inputs, inputTokensPerCall, outputTokensPerCall, modelCallsPerHour, parts, total: bedrock + compute + requests + logs + dataOut };
}
