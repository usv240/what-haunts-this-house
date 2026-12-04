// Spec 06 task 7.1: the Pipe Test (requirement 9, P06.7).
import { readFileSync } from 'node:fs';
import { BANNED_WORDS, BUILDING_PHRASES, buildWaterRequest, ownCheckLine, type RecordBundle, requestText } from '@what-haunts/records';
import axe from 'axe-core';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { PIPE_CHOICES, PIPE_GUIDE_LINK, PIPE_STEPS, PIPE_TESTING_COST, pipeTestOffered, type PipeChoiceId } from '../src/pipe-test.ts';
import { SAMPLES } from '../src/samples.ts';
import { sampleBundle } from './helpers.ts';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const guide = JSON.parse(readFileSync(new URL('../../../docs/sources/epa-protect-your-tap-2026-12-03.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')) as { page: string; nodes: Array<{ description: string }> };
/** EPA's guide text as the saved JSON holds it, with the HTML taken out. */
const EPA_TEXT = guide.nodes
  .map((n) => n.description.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '))
  .join(' ')
  .replace(/\s+/g, ' ');
const doc = (html: string): Document => new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
const page = (b: RecordBundle): Document => doc(renderToStaticMarkup(<App initial={{ kind: 'shown', bundle: b, sampleNote: null }} mode="direct" />));
const basement = (d: Document): Element | undefined => [...d.querySelectorAll('.room-card')].find((c) => c.querySelector('h3')?.textContent?.includes('Basement'));
const plainText = (s: string): void => {
  expect(s).not.toMatch(BANNED_WORDS);
  expect(s).not.toMatch(BUILDING_PHRASES);
  expect(s).not.toMatch(/[\u2010-\u2015\u2212!]/);
};

async function variants(): Promise<Record<'lead' | 'unknown' | 'notCovered' | 'nearby' | 'nonLead', RecordBundle>> {
  const ny = await sampleBundle('example-ny');
  const perdido = await sampleBundle('perdido');
  const sl = ny.findings.find((f) => f.kind === 'service-line')!;
  const unknown: RecordBundle = { ...ny, findings: ny.findings.map((f) => (f === sl ? { ...f, record: { ...f.record, category: 'unknown' } } : f)) };
  const nonLead: RecordBundle = {
    ...ny,
    findings: ny.findings.filter((f) => f !== sl),
    quietRooms: [...ny.quietRooms, { ...sl, kind: 'service-line', line: 'The New York inventory lists the service line at this address as non-lead.', record: { ...sl.record, category: 'non-lead' } }],
  };
  const nearby: RecordBundle = {
    ...perdido,
    nearby: {
      kind: 'few',
      system: { pwsid: 'PA1510001', name: 'Philadelphia Water Department', layer: 'https://example.org/layer', lookupPage: 'https://example.org/lookup', updated: 'layer last edited Nov 28, 2026' },
      total: 4,
      fetchedAt: '2026-12-04T00:00:00.000Z',
      link: 'https://example.org/layer',
    },
  };
  return { lead: ny, unknown, notCovered: perdido, nearby, nonLead };
}

/** Mounts the page in jsdom, records every request and storage write, and runs `body`. */
async function mounted<T>(body: (w: Window & typeof globalThis, seen: { requests: string[]; stored: string[] }) => Promise<T>): Promise<T> {
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>t</title></head><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'https://example.org/' });
  const w = dom.window as unknown as Window & typeof globalThis;
  const seen = { requests: [] as string[], stored: [] as string[] };
  const g = globalThis as Record<string, unknown>;
  const keys = ['window', 'document', 'HTMLElement', 'Node', 'Element', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT', 'fetch'];
  const saved = Object.fromEntries(keys.map((k) => [k, g[k]]));
  const fakeFetch = async (input: unknown, init?: RequestInit): Promise<Response> => {
    seen.requests.push(`${String(input)} ${JSON.stringify(init?.headers ?? {})} ${typeof init?.body === 'string' ? init.body : ''}`);
    return Response.json({ message: 'The records could not be read.' }, { status: 503 });
  };
  // Spied on the prototype: a property set on a Storage object would itself be stored as an item.
  const set = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
    seen.stored.push(`${k}=${v}`);
    set.call(this, k, v);
  };
  const obs = new w.MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) if (n instanceof w.HTMLScriptElement || n instanceof w.HTMLImageElement || n instanceof w.HTMLLinkElement) seen.requests.push((n as HTMLScriptElement).src || (n as HTMLLinkElement).href || '');
  });
  obs.observe(w.document, { childList: true, subtree: true });
  Object.assign(g, {
    window: w,
    document: w.document,
    HTMLElement: w.HTMLElement,
    Node: w.Node,
    Element: w.Element,
    requestAnimationFrame: w.requestAnimationFrame.bind(w),
    cancelAnimationFrame: w.cancelAnimationFrame.bind(w),
    IS_REACT_ACT_ENVIRONMENT: false,
    fetch: fakeFetch,
  });
  w.fetch = fakeFetch as typeof fetch;
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(w.document.getElementById('root')!);
  try {
    root.render(<App mode="server" />);
    await tick(50);
    return await body(w, seen);
  } finally {
    root.unmount();
    obs.disconnect();
    await tick(50);
    Object.assign(g, saved);
    w.close();
  }
}
const tick = (ms = 20): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function openSample(w: Window, id: 'perdido' | 'example-ny'): Promise<void> {
  const s = SAMPLES.find((x) => x.id === id)!;
  ([...w.document.querySelectorAll('.samples button')].find((b) => b.textContent === s.button) as HTMLButtonElement).click();
  const end = Date.now() + 5_000;
  while (Date.now() < end && !w.document.querySelector('.results[data-complete="true"]')) await tick();
  await tick(50);
}
const button = (w: Window, text: string): HTMLButtonElement => {
  const b = [...w.document.querySelectorAll('button')].find((x) => x.textContent === text);
  if (!b) throw new Error(`no button ${text}`);
  return b as HTMLButtonElement;
};
async function toChoices(w: Window): Promise<void> {
  button(w, 'Check the pipe yourself').click();
  await tick();
  for (let i = 0; i < PIPE_STEPS.length; i++) {
    button(w, 'Next step').click();
    await tick();
  }
}
async function pick(w: Window, id: PipeChoiceId): Promise<void> {
  (w.document.querySelector(`input[name="pipe-found"][value="${id}"]`) as HTMLInputElement).click();
  await tick();
}

describe('the Pipe Test', () => {
  it('06:9.1 the basement offers "Check the pipe yourself" when the line is lead, unknown, not covered or a nearby count, and not for a non-lead row', async () => {
    const v = await variants();
    for (const k of ['lead', 'unknown', 'notCovered', 'nearby'] as const) {
      expect(pipeTestOffered(v[k]), k).toBe(true);
      const card = basement(page(v[k]))!;
      expect([...card.querySelectorAll('button')].map((b) => b.textContent), k).toContain('Check the pipe yourself');
      expect(card.querySelector('.pipe-invite')?.textContent).toBeTruthy();
    }
    expect(pipeTestOffered(v.nonLead)).toBe(false);
    expect([...(basement(page(v.nonLead))?.querySelectorAll('button') ?? [])].map((b) => b.textContent)).not.toContain('Check the pipe yourself');
  });

  it("06:9.1 the steps are EPA's own, quoted from the saved guide, linked, with no banned word or building phrase", () => {
    expect(PIPE_GUIDE_LINK).toBe(guide.page);
    expect(PIPE_GUIDE_LINK).toBe('https://www.epa.gov/ground-water-and-drinking-water/protect-your-tap-quick-check-lead-0');
    expect(PIPE_STEPS.map((s) => s.title)).toEqual(['Find the water meter', 'Find where the service line comes in', 'Scratch the pipe gently with a key or coin', 'Hold a magnet to it']);
    for (const s of PIPE_STEPS) {
      expect(s.quotes.length).toBeGreaterThan(0);
      for (const q of s.quotes) expect(EPA_TEXT, q).toContain(q);
      plainText([s.title, ...s.quotes, s.plain ?? ''].join(' '));
    }
  });

  it("06:9.2 it asks what the visitor found and answers with EPA's result for that choice, quoted without H4 words", () => {
    expect(PIPE_CHOICES.map((c) => c.label)).toEqual([
      'Plastic',
      'Orange like a penny, and a magnet does not stick',
      'Hard to scratch, and a magnet sticks',
      'Easy to scratch, and a magnet does not stick',
      'I cannot tell',
    ]);
    for (const c of PIPE_CHOICES) {
      expect(c.epa.length).toBeGreaterThan(0);
      for (const q of c.epa) expect(EPA_TEXT, q).toContain(q);
      plainText([c.label, c.found, ...c.epa].join(' '));
    }
    expect(PIPE_CHOICES.flatMap((c) => c.epa).join(' ')).not.toContain('There is no safe level');
    expect(EPA_TEXT).toContain(PIPE_TESTING_COST);
    expect(PIPE_TESTING_COST).toBe('Testing costs between $15.00 and $100.00.');
  });

  it('06:9.2 the stepper works by keyboard: real buttons and radios, 44 px targets, focus on each step, the result and the guide link, axe clean', async () => {
    await mounted(async (w) => {
      await openSample(w, 'example-ny');
      const open = button(w, 'Check the pipe yourself');
      expect(open.getAttribute('aria-expanded')).toBe('false');
      open.click();
      await tick();
      expect(open.getAttribute('aria-expanded')).toBe('true');
      const region = w.document.getElementById(open.getAttribute('aria-controls')!)!;
      expect(w.document.activeElement?.classList.contains('pipe-step-h')).toBe(true);
      expect(region.textContent).toContain(PIPE_STEPS[0]!.quotes[0]);
      button(w, 'Next step').click();
      await tick();
      expect(w.document.activeElement?.textContent).toContain(PIPE_STEPS[1]!.title);
      button(w, 'Back').click();
      await tick();
      expect(w.document.activeElement?.textContent).toContain(PIPE_STEPS[0]!.title);
      for (let i = 0; i < PIPE_STEPS.length; i++) {
        button(w, 'Next step').click();
        await tick();
      }
      const radios = [...region.querySelectorAll('input[type="radio"][name="pipe-found"]')] as HTMLInputElement[];
      expect(radios.map((r) => r.value)).toEqual(PIPE_CHOICES.map((c) => c.id));
      for (const r of radios) expect(r.closest('label')).not.toBeNull();
      expect(region.querySelector('fieldset legend')?.textContent).toBe('What did you find?');
      await pick(w, 'lead');
      const result = region.querySelector('.pipe-result')!;
      expect(result.textContent).toContain(PIPE_CHOICES[3]!.epa[0]);
      expect(result.textContent).toContain('EPA says');
      expect(result.textContent).toContain(PIPE_TESTING_COST);
      expect(result.querySelector(`a[href="${PIPE_GUIDE_LINK}"]`)).not.toBeNull();
      plainText(region.textContent ?? '');
      const g = globalThis as Record<string, unknown>;
      const r = await axe.run(w.document.documentElement, { rules: { 'color-contrast': { enabled: false } } });
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`), JSON.stringify(g.document === w.document)).toEqual([]);
      button(w, 'Close the guide').click();
      await tick();
      expect(w.document.activeElement).toBe(button(w, 'Check the pipe yourself'));
    });
    expect(css).toMatch(/\.pipe-test button,\s*\.pipe-test label\s*\{[^}]*min-height: 44px/);
  });

  it('06:9.3 the answer stays in the page memory only: no storage, no cookie', async () => {
    await mounted(async (w, seen) => {
      await openSample(w, 'perdido');
      await toChoices(w);
      await pick(w, 'galvanized');
      await pick(w, 'plastic');
      expect(seen.stored.join(' ')).not.toMatch(/plastic|galvanized|pipe/i);
      expect(Object.keys(w.localStorage).filter((k) => k !== 'whth-theme')).toEqual([]);
      expect(w.sessionStorage.length).toBe(0);
      expect(w.document.cookie).toBe('');
    });
  });

  it('06:9.4 with an answer the water system request adds one line, marked as the visitor\'s own check, not a record', async () => {
    const v = await variants();
    const lead = PIPE_CHOICES.find((c) => c.id === 'lead')!;
    const line = ownCheckLine(lead.found);
    expect(line).toBe("My own check, following EPA's Protect Your Tap guide, found: a pipe that is easy to scratch, and a magnet does not stick. This is my own check, not a record.");
    for (const b of [v.lead, v.unknown, v.notCovered, v.nearby]) {
      const req = buildWaterRequest(b, line)!;
      expect(req.lines.filter((l) => l === line)).toHaveLength(1);
      expect(req.to).toMatch(/likely serve|does not name the water system/);
      plainText(requestText(req));
    }
    expect(buildWaterRequest(v.notCovered)).toBeNull();
    await mounted(async (w) => {
      await openSample(w, 'perdido');
      expect(w.document.querySelector('#letter')?.textContent).not.toContain('To the water system');
      await toChoices(w);
      await pick(w, 'cannot');
      const own = w.document.querySelector('#letter .own-check')!;
      expect(own.textContent).toBe(ownCheckLine(PIPE_CHOICES[4]!.found));
      expect(w.document.querySelector('#letter')?.textContent).toContain('likely serves this address');
      button(w, 'Clear my answer').click();
      await tick();
      expect(w.document.querySelector('#letter .own-check')).toBeNull();
    });
  });

  it('P06.7: for any Pipe Test answer sequence, no fetch or script request made by the page carries the answer, and the water system request holds the answer line if and only if an answer was given', async () => {
    const v = await variants();
    const step = fc.oneof(fc.constantFrom(...PIPE_CHOICES.map((c) => c.id)), fc.constant('clear' as const));
    // The pure half: the request holds the line exactly when the last step leaves an answer.
    fc.assert(
      fc.property(fc.array(step, { maxLength: 8 }), fc.constantFrom(v.lead, v.unknown, v.notCovered, v.nearby), (seq, b) => {
        let answer: PipeChoiceId | null = null;
        for (const s of seq) answer = s === 'clear' ? null : s;
        const line = answer === null ? null : ownCheckLine(PIPE_CHOICES.find((c) => c.id === answer)!.found);
        const req = buildWaterRequest(b, line);
        const text = req ? requestText(req) : '';
        expect(text.includes("My own check, following EPA's Protect Your Tap guide")).toBe(answer !== null);
        if (line) expect(text).toContain(line);
      }),
      { numRuns: 200 },
    );
    // The page half: answer in the page, then ask for the records again and look at every request it made.
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 4 }), async (seq) => {
        await mounted(async (w, seen) => {
          await openSample(w, 'perdido');
          await toChoices(w);
          let answer: PipeChoiceId | null = null;
          for (const s of seq) {
            if (s === 'clear') {
              const c = [...w.document.querySelectorAll('button')].find((x) => x.textContent === 'Clear my answer') as HTMLButtonElement | undefined;
              c?.click();
              await tick();
              answer = null;
            } else {
              await pick(w, s);
              answer = s;
            }
          }
          const letter = w.document.querySelector('#letter')?.textContent ?? '';
          expect(letter.includes("My own check, following EPA's Protect Your Tap guide")).toBe(answer !== null);
          const input = w.document.getElementById('address') as HTMLInputElement;
          const set = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value')!.set!;
          set.call(input, '1300 Perdido St, New Orleans, LA 70112');
          input.dispatchEvent(new w.Event('input', { bubbles: true }));
          (w.document.querySelector('form.lookup') as HTMLFormElement).requestSubmit();
          await tick(100);
          expect(seen.requests.length).toBeGreaterThan(0);
          const all = seen.requests.join('\n').toLowerCase();
          for (const c of PIPE_CHOICES) {
            expect(all).not.toContain(c.id === 'lead' ? 'magnet' : c.id);
            expect(all).not.toContain(c.found.toLowerCase());
          }
          expect(all).not.toContain('my own check');
        });
      }),
      { numRuns: 5 },
    );
  });
});
