// Spec 06 task 5.2: the house wakes up as the records arrive, and the flood map recovers (requirements 5 and 8).
import { readFileSync } from 'node:fs';
import { BANNED_WORDS, BUILDING_PHRASES, type ProgressEvent, type RecordBundle } from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, type Phase } from '../src/App.tsx';
import { routeClient } from '../src/clients.ts';
import { applyEvent, finishReveal, LOOKUP_START, retryLabel, type Reveal, SAMPLE_START, startReveal } from '../src/progress.ts';
import { runSample, SAMPLES, type Sample } from '../src/samples.ts';
import { viewModel } from '../src/view.ts';

const perdido = SAMPLES.find((s) => s.id === 'perdido')!;
const ny = SAMPLES.find((s) => s.id === 'example-ny')!;
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

function doc(html: string): Document {
  return new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
}
const render = (initial: Phase): Document => doc(renderToStaticMarkup(<App initial={initial} mode="direct" />));

async function recorded(s: Sample, opts: { stageMs?: (i: number) => number } = {}): Promise<{ events: ProgressEvent[]; bundle: RecordBundle }> {
  const events: ProgressEvent[] = [];
  const r = await runSample(s, 2026, { onProgress: (e) => events.push(e), ...(opts.stageMs ? { stageMs: opts.stageMs } : {}) });
  if (r.state !== 'bundle') throw new Error('no bundle');
  return { events, bundle: r.bundle };
}

const loadingPhase = (rv: Reveal): Phase => ({ kind: 'loading', label: SAMPLE_START, sampleNote: null, rows: rv.rows, partial: rv.partial });
const stamp = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g;

describe('the house wakes up', () => {
  it('06:5.2 one status row per source while reading: waiting, reading, answered, or failed with a plain reason and a retry button for that source only', async () => {
    const { events } = await recorded(perdido);
    let rv = startReveal(SAMPLE_START);
    rv = applyEvent(rv, { source: 'flood', state: 'asking' });
    rv = applyEvent(rv, { source: 'nri', state: 'asking' });
    rv = applyEvent(rv, events.find((e) => e.source === 'nri' && e.state === 'answered')!);
    rv = applyEvent(rv, { source: 'radon', state: 'asking' });
    rv = applyEvent(rv, { source: 'radon', state: 'failed', message: 'The EPA radon zone map sent an error.' });
    const d = render(loadingPhase(rv));
    const rows = [...d.querySelectorAll('.status-rows > li')];
    expect(rows.map((r) => r.getAttribute('data-source'))).toEqual(['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims']);
    const state = (s: string) => d.querySelector(`.status-rows > li[data-source="${s}"]`)!.getAttribute('data-state');
    expect([state('flood'), state('nri'), state('disasters'), state('radon')]).toEqual(['reading', 'answered', 'waiting', 'failed']);
    const radon = d.querySelector('.status-rows > li[data-source="radon"]')!;
    expect(radon.textContent).toContain('The EPA radon zone map sent an error.');
    const buttons = [...d.querySelectorAll('.status-rows button')];
    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.textContent).toBe(retryLabel('radon'));
    expect(retryLabel('radon')).toBe('Ask the EPA radon zone map again');
  });

  it('06:5.3 each room lights as its source answers, and the sample shows at least 3 distinct house states before it is complete', async () => {
    const { events } = await recorded(perdido);
    let rv = startReveal(SAMPLE_START);
    const states = new Set<string>();
    let lit = 0;
    for (const e of events) {
      rv = applyEvent(rv, e);
      if (!rv.partial) continue;
      const d = render(loadingPhase(rv));
      const now = d.querySelectorAll('.house .room.lit').length + d.querySelectorAll('.house button.ghost').length;
      expect(now).toBeGreaterThanOrEqual(lit);
      lit = now;
      states.add(d.querySelector('.house')!.outerHTML);
    }
    expect(states.size).toBeGreaterThanOrEqual(3);
  });

  it('06:5.3 ghosts enter one by one: a class with opacity and a 12 px rise, 240 ms, an ease-out curve and a 60 ms stagger', async () => {
    const { bundle } = await recorded(perdido);
    const d = render({ kind: 'shown', bundle, sampleNote: null });
    const ghosts = [...d.querySelectorAll('.house button.ghost')];
    expect(ghosts.length).toBe(bundle.findings.length);
    ghosts.forEach((g, i) => {
      expect(g.classList.contains('enter')).toBe(true);
      expect(g.getAttribute('style')).toContain(`--i:${i}`);
    });
    const rule = /\.ghost\.enter\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/animation:\s*ghost-enter 240ms cubic-bezier\(0\.23, 1, 0\.32, 1\) both/);
    expect(rule).toContain('animation-delay: calc(var(--i) * 60ms)');
    const frames = /@keyframes ghost-enter\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(frames).toMatch(/from\s*\{[^}]*opacity:\s*0;[^}]*transform:\s*translateY\(12px\)/);
    expect(frames).toMatch(/to\s*\{[^}]*opacity:\s*1;[^}]*transform:\s*translateY\(0\)/);
    expect(css).not.toMatch(/transition:\s*all/);
  });

  it('06:5.4 with prefers-reduced-motion: reduce, the entrance does nothing and every state shows still', () => {
    const block = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(block).toMatch(/animation:\s*none !important/);
    expect(block).toMatch(/transition:\s*none !important/);
    expect(block).toMatch(/\.ghost\.enter\s*\{[^}]*opacity:\s*1[^}]*transform:\s*none/);
  });

  it('06:5.5 one polite live region announces the start, each source answered or failed, and the complete house, each once', async () => {
    const { events, bundle } = await recorded(perdido);
    let rv = startReveal(LOOKUP_START);
    for (const e of [...events, ...events]) rv = applyEvent(rv, e);
    rv = finishReveal(rv, bundle);
    rv = finishReveal(rv, bundle);
    expect(rv.said[0]).toBe(LOOKUP_START);
    expect(new Set(rv.said).size).toBe(rv.said.length);
    expect(rv.said.at(-1)).toMatch(/^The house is complete/);
    expect(rv.said).toContain('The FEMA flood map answered.');
    expect(rv.said).toContain('The FEMA National Risk Index answered.');
    const finals = events.filter((e) => e.state === 'answered' || e.state === 'failed' || e.state === 'timed-out');
    expect(rv.said).toHaveLength(finals.length + 2);
    for (const s of rv.said) {
      expect(s).not.toMatch(BANNED_WORDS);
      expect(s).not.toMatch(BUILDING_PHRASES);
      expect(s).not.toMatch(/[!\u2010-\u2015]/);
    }
    const d = render(loadingPhase(rv));
    expect(d.querySelectorAll('[aria-live]')).toHaveLength(1);
    expect(d.querySelector('[aria-live]')!.getAttribute('aria-live')).toBe('polite');
  });

  it('P06.3: for any order in which the sources answer, the final view and page equal those built from the bundle without a progress callback', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(fc.integer({ min: 0, max: 12 }), { minLength: 9, maxLength: 9 }), fc.boolean(), async (ms, useNy) => {
        const s = useNy ? ny : perdido;
        const withP = await recorded(s, { stageMs: (i) => ms[i % ms.length]! });
        const plain = await runSample(s, 2026);
        if (plain.state !== 'bundle') throw new Error('no bundle');
        const norm = (x: unknown) => JSON.stringify(x).replace(stamp, 'T');
        expect(norm(viewModel(withP.bundle))).toBe(norm(viewModel(plain.bundle)));
        let rv = startReveal(SAMPLE_START);
        for (const e of withP.events) rv = applyEvent(rv, e);
        const finals = new Map<string, number>();
        for (const e of withP.events) if (e.state !== 'asking') finals.set(e.source, (finals.get(e.source) ?? 0) + 1);
        for (const n of finals.values()) expect(n).toBe(1);
        const page = (b: RecordBundle) => renderToStaticMarkup(<App initial={{ kind: 'shown', bundle: b, sampleNote: s.note }} mode="direct" />).replace(stamp, 'T');
        expect(page(withP.bundle)).toBe(page(plain.bundle));
      }),
      { numRuns: 12 },
    );
  });

  it('06:5.6 a sample played through the page ends on the page built from the full bundle', async () => {
    const { bundle } = await recorded(perdido);
    const dom = new JSDOM('<!doctype html><html lang="en"><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'https://example.org/' });
    const w = dom.window as unknown as Window & typeof globalThis;
    const g = globalThis as Record<string, unknown>;
    const keys = ['window', 'document', 'HTMLElement', 'Node', 'Element', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT'];
    const saved = Object.fromEntries(keys.map((k) => [k, g[k]]));
    Object.assign(g, {
      window: w,
      document: w.document,
      HTMLElement: w.HTMLElement,
      Node: w.Node,
      Element: w.Element,
      requestAnimationFrame: w.requestAnimationFrame.bind(w),
      cancelAnimationFrame: w.cancelAnimationFrame.bind(w),
      IS_REACT_ACT_ENVIRONMENT: false,
    });
    try {
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(w.document.getElementById('root')!);
      root.render(<App mode="direct" />);
      await new Promise((r) => setTimeout(r, 50));
      const button = [...w.document.querySelectorAll('.samples button')].find((b) => b.textContent === perdido.button) as HTMLButtonElement;
      button.click();
      const seen = new Set<string>();
      const end = Date.now() + 5_000;
      while (Date.now() < end && !w.document.querySelector('.results[data-complete="true"]')) {
        const h = w.document.querySelector('.house');
        if (h) seen.add(h.outerHTML);
        await new Promise((r) => setTimeout(r, 20));
      }
      expect(w.document.querySelector('.results[data-complete="true"]')).not.toBeNull();
      expect(seen.size).toBeGreaterThanOrEqual(3);
      const live = w.document.querySelector('[aria-live="polite"]')!;
      const said = [...live.querySelectorAll('p')].map((p) => p.textContent);
      expect(said[0]).toBe(SAMPLE_START);
      expect(said.at(-1)).toMatch(/^The house is complete/);
      // React ids and the way a browser writes a style attribute differ between the two renders, and nothing else may.
      const ids = (s: string) =>
        s
          .replace(stamp, 'T')
          .replace(/«[^»]*»|:r[0-9a-z]+:/g, 'ID')
          .replace(/style="([^"]*)"/g, (_m, v: string) => `style="${v.replace(/\s+/g, '').replace(/;$/, '')}"`);
      const shown = ids(w.document.querySelector('.results')!.outerHTML);
      const built = ids(doc(renderToStaticMarkup(<App initial={{ kind: 'shown', bundle, sampleNote: perdido.note }} mode="direct" />)).querySelector('.results')!.outerHTML);
      expect(shown).toBe(built);
      root.unmount();
      // Let React and jsdom finish their last events while the globals still point at this window.
      await new Promise((r) => setTimeout(r, 50));
    } finally {
      Object.assign(g, saved);
      w.close();
    }
  });
});

describe('the flood map recovers', () => {
  const noFlood: Sample = { ...perdido, routes: perdido.routes.filter(([m]) => !m(new URL('https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query'))) };

  it('06:8.2 after two tries the ground floor card and the status row show the message, a retry button for the flood map only, and the FEMA viewer link', async () => {
    const r = await runSample(noFlood, 2026);
    if (r.state !== 'bundle') throw new Error('no bundle');
    const d = render({ kind: 'shown', bundle: r.bundle, sampleNote: null });
    const msg = 'The FEMA flood map did not answer, twice. The other records are below.';
    const ground = [...d.querySelectorAll('.room-card')].find((c) => c.querySelector('h3')?.textContent?.includes('Ground floor'));
    expect(ground, 'the ground floor card is never blank').toBeDefined();
    for (const box of [ground!, d.querySelector('.status-rows > li[data-source="flood"]')!]) {
      expect(box.textContent).toContain(msg);
      const link = box.querySelector('a[href="https://msc.fema.gov/portal/search"]');
      expect(link?.textContent).toBe('FEMA Flood Map Service Center');
      const buttons = [...box.querySelectorAll('button')].filter((b) => b.textContent?.startsWith('Ask '));
      expect(buttons.map((b) => b.textContent)).toEqual(['Ask the FEMA flood map again']);
    }
    expect([...d.querySelectorAll('.status-rows > li')].map((l) => l.getAttribute('data-source'))).toEqual(['flood']);
  });

  it('06:8.2 the server version asks again with a new lookup of the matched address, through our own route', async () => {
    const r = await runSample(noFlood, 2026);
    if (r.state !== 'bundle') throw new Error('no bundle');
    const g = globalThis as { fetch: typeof fetch };
    const saved = g.fetch;
    const bodies: string[] = [];
    g.fetch = (async (path: string, init: RequestInit) => {
      bodies.push(`${path} ${String(init.body)}`);
      return new Response(JSON.stringify({ state: 'bundle', bundle: { ...r.bundle, messages: [] } }), { status: 200 });
    }) as typeof fetch;
    try {
      const b = await routeClient().retrySource('flood', r.bundle);
      expect(b.messages).toEqual([]);
      expect(bodies).toEqual([`/api/records ${JSON.stringify({ address: r.bundle.place.matchedAddress })}`]);
    } finally {
      g.fetch = saved;
    }
  });
});
