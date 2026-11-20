// Fake HTTP client for tests (design section 6.1). It answers only scripted URLs, after a
// latency on the fake clock, so no test can reach a real host.
import { abortError, type HttpClient, type HttpResponse, NetworkError } from '../src/deps.ts';
import type { FakeClock } from './fake-clock.ts';
import { FIXTURES_ROOT, loadFixture } from './fixtures.ts';

export interface Step {
  match: (url: URL) => boolean;
  latencyMs: number;
  outcome: { status: number; fixture: string } | { status: number; json: unknown } | 'network-error';
  /** How many calls this step answers. Unlimited when absent. */
  times?: number;
}

export interface Call {
  url: URL;
  startedAt: number;
  aborted: boolean;
}

export class FakeHttp implements HttpClient {
  calls: Call[] = [];
  private readonly used = new Map<Step, number>();
  private readonly fixtureRoot: string;
  private readonly clock: FakeClock;
  private readonly steps: Step[];

  constructor(clock: FakeClock, steps: Step[], options: { fixtureRoot?: string } = {}) {
    this.clock = clock;
    this.steps = steps;
    this.fixtureRoot = options.fixtureRoot ?? FIXTURES_ROOT;
  }

  async get(url: string, init: { signal: AbortSignal }): Promise<HttpResponse> {
    const parsed = new URL(url);
    const step = this.steps.find(
      (s) => s.match(parsed) && (s.times === undefined || (this.used.get(s) ?? 0) < s.times),
    );
    if (!step) throw new Error(`FakeHttp: unscripted URL ${parsed.hostname}${parsed.pathname}`);
    this.used.set(step, (this.used.get(step) ?? 0) + 1);
    const call: Call = { url: parsed, startedAt: this.clock.now(), aborted: false };
    this.calls.push(call);
    try {
      await this.clock.sleep(step.latencyMs, init.signal);
    } catch (e) {
      call.aborted = true;
      throw e;
    }
    if (init.signal.aborted) {
      call.aborted = true;
      throw abortError();
    }
    const { outcome } = step;
    if (outcome === 'network-error') throw new NetworkError();
    const json = 'fixture' in outcome ? loadFixture(outcome.fixture, this.fixtureRoot) : structuredClone(outcome.json);
    return { status: outcome.status, json };
  }
}
