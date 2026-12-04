// Spec 06 task 6.2: the model does visible work, as one voice line per ghost (requirement 7).
import { buildLetter, buildWaterRequest, type Finding, letterText, type RecordBundle, requestText } from '@what-haunts/records';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { SAMPLES } from '../src/samples.ts';
import { SourcePanel } from '../src/SourcePanel.tsx';
import { panelFor, viewModel } from '../src/view.ts';
import { fetchVoices, MODEL_MARK, VOICES_LINE, voiceFor } from '../src/words-client.ts';
import { sampleBundle } from './helpers.ts';

const FN = 'https://abc123.lambda-url.us-east-1.on.aws';
const GOOD = 'I tug at the shutters when the hurricane comes in.';
const doc = (html: string): Document => new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
const page = (b: RecordBundle, voices?: Record<string, string>): Document =>
  doc(renderToStaticMarkup(<App initial={{ kind: 'shown', bundle: b, sampleNote: null }} mode="direct" serverUrl={FN} {...(voices ? { initialVoices: voices } : {})} />));
const hurricane = (b: RecordBundle): Finding => b.findings.find((f) => f.id === 'hazard:HRCN')!;
const itemFor = (d: Document, name: string): Element => {
  const h = [...d.querySelectorAll('.results h2')].find((x) => x.textContent === 'Ghosts')!;
  return [...h.nextElementSibling!.querySelectorAll(':scope > li')].find((li) => li.querySelector('.link-btn')?.textContent === name)!;
};

describe('voice lines', () => {
  it('06:7.1 the ghost list and the source panel show the name, the voice line in italic with "Written by a model" right after it in the same paragraph, then the record line', async () => {
    const b = await sampleBundle('perdido');
    const f = hurricane(b);
    const d = page(b, { [f.id]: GOOD });
    const li = itemFor(d, 'The Shutter Puller');
    const kids = [...li.children];
    expect(kids[0]!.classList.contains('link-btn')).toBe(true);
    const voice = kids[1]!;
    expect(voice.tagName).toBe('P');
    const em = voice.querySelector('em')!;
    expect(em.textContent).toBe(GOOD);
    const mark = voice.querySelector('.model-mark')!;
    expect(mark.textContent).toBe(MODEL_MARK);
    expect(em.nextSibling?.textContent).toBe(' ');
    expect(em.nextSibling?.nextSibling).toBe(mark);
    expect(em.getAttribute('aria-describedby')).toBe(mark.id);
    expect(d.getElementById(mark.id)).toBe(mark);
    expect(kids[2]!.textContent?.replace(/i(?=\.)/g, '')).toContain(f.line.slice(0, 30));
    // Only the ghost with a voice line carries the mark.
    expect(d.querySelectorAll('.results .model-mark')).toHaveLength(1);

    const vm = viewModel(b);
    const g = vm.ghosts.find((x) => x.item.id === f.id)!;
    const p = panelFor(vm, g.key, (x) => x.line, null, { [f.id]: GOOD })!;
    expect(p.voice).toBe(GOOD);
    const pd = doc(renderToStaticMarkup(<SourcePanel panel={p} onClose={() => undefined} />));
    const title = pd.querySelector('#panel-title')!;
    const pv = title.nextElementSibling!;
    expect(pv.querySelector('em')?.textContent).toBe(GOOD);
    expect(pv.querySelector('em')?.getAttribute('aria-describedby')).toBe(pv.querySelector('.model-mark')?.id);
    expect(pv.nextElementSibling?.textContent).toBe(f.line);
  });

  it('06:7.2 the page checks each voice line again and drops any line that fails', async () => {
    const b = await sampleBundle('perdido');
    const f = hurricane(b);
    for (const bad of ['I came in 1965.', 'You are safe with me.', 'I haunt this house.', 'I bring the hail.', 'x'.repeat(91)]) {
      expect(voiceFor({ [f.id]: bad }, f)).toBeNull();
      expect(page(b, { [f.id]: bad }).querySelectorAll('.voice-line')).toHaveLength(0);
    }
    const reply = async () => Response.json({ items: [{ id: f.id, voice: GOOD }, { id: 'hazard:HAIL', voice: 'I drum in 1999.' }, { id: 'nope', voice: GOOD }, { id: 'hazard:LTNG', voice: 3 }] });
    expect(await fetchVoices(`${FN}/api/words`, b.findings, reply as never)).toEqual({ [f.id]: GOOD });
  });

  it('06:7.3 the record line stays the template line, in the list, on the drawing and in the panel', async () => {
    const b = await sampleBundle('perdido');
    const voices = Object.fromEntries(b.findings.map((f) => [f.id, GOOD]));
    const d = page(b, voices);
    const vm = viewModel(b);
    for (const g of vm.ghosts) {
      const li = itemFor(d, g.name);
      const ps = [...li.querySelectorAll('p')];
      const plain = ps.at(-1)!.cloneNode(true) as Element;
      for (const t of plain.querySelectorAll('.tip')) t.remove();
      expect(plain.textContent).toBe(g.item.line);
      expect(d.querySelector(`button.ghost[aria-label="${g.name}. ${g.item.line}"]`)).not.toBeNull();
      expect(panelFor(vm, g.key, (x) => x.line, null, voices)!.line).toBe(g.item.line);
    }
  });

  it('06:7.4 the letter holds no model text, on screen, copied or printed', async () => {
    const b = await sampleBundle('example-ny');
    const voices = Object.fromEntries(b.findings.map((f) => [f.id, 'I wait in the cellar for anyone who listens.']));
    const d = page(b, voices);
    const letter = d.querySelector('#letter')!;
    expect(letter.textContent).not.toContain('I wait in the cellar');
    expect(letter.querySelectorAll('.model-mark')).toHaveLength(0);
    const copied = letterText(buildLetter(b, b.claims)) + requestText(buildWaterRequest(b)!);
    for (const f of b.findings) expect(copied).not.toContain(voices[f.id]!);
    expect(d.querySelectorAll('.results .voice-line').length).toBeGreaterThan(0);
  });

  it('06:7.5 if the words function fails, is slow or refuses, the ghosts stay silent and nothing else changes', async () => {
    const b = await sampleBundle('perdido');
    const f = hurricane(b);
    const failing = [
      async () => {
        throw new TypeError('Failed to fetch');
      },
      async () => new Response('{"message":"Too many requests."}', { status: 429 }),
      async () => new Response('{"items":[]}', { status: 500 }),
      async () => new Response('not json', { status: 200 }),
      (_u: string, init: RequestInit) => new Promise<Response>((_r, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))),
    ];
    for (const fn of failing) expect(await fetchVoices(`${FN}/api/words`, b.findings, fn as never, 20)).toEqual({});
    const results = (d: Document): string => d.querySelector('.results')!.outerHTML;
    const silent = results(page(b));
    expect(results(page(b, {}))).toBe(silent);
    expect(results(page(b, { [f.id]: 'I came in 1965.' }))).toBe(silent);
    expect(silent).not.toContain('voice-line');
  });

  it('06:7.6 while the words call runs the live region says "The ghosts are finding their voices." once, and a failed call changes nothing else', async () => {
    const perdido = SAMPLES.find((s) => s.id === 'perdido')!;
    const run = async (ask: () => Promise<Record<string, string>>): Promise<{ said: string[]; voices: number; results: string }> => {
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
        root.render(<App mode="direct" askVoices={ask} />);
        await new Promise((r) => setTimeout(r, 50));
        const button = [...w.document.querySelectorAll('.samples button')].find((x) => x.textContent === perdido.button) as HTMLButtonElement;
        button.click();
        const end = Date.now() + 5_000;
        while (Date.now() < end && !w.document.querySelector('.results[data-complete="true"]')) await new Promise((r) => setTimeout(r, 20));
        await new Promise((r) => setTimeout(r, 300));
        const said = [...w.document.querySelectorAll('[aria-live="polite"] p')].map((p) => p.textContent ?? '');
        const out = { said, voices: w.document.querySelectorAll('.results .voice-line').length, results: w.document.querySelector('.results')!.outerHTML };
        root.unmount();
        await new Promise((r) => setTimeout(r, 50));
        return out;
      } finally {
        Object.assign(g, saved);
        w.close();
      }
    };
    const ok = await run(() => new Promise((r) => setTimeout(() => r({ 'hazard:HRCN': GOOD }), 100)));
    expect(ok.said.filter((s) => s === VOICES_LINE)).toHaveLength(1);
    expect(ok.said.indexOf(VOICES_LINE)).toBeGreaterThan(ok.said.findIndex((s) => s.startsWith('The house is complete')));
    expect(ok.voices).toBe(1);
    const failed = await run(() => Promise.reject(new Error('down')));
    expect(failed.said.filter((s) => s === VOICES_LINE)).toHaveLength(1);
    expect(failed.voices).toBe(0);
    expect(failed.said.at(-1)).toBe(VOICES_LINE);
    const norm = (s: string): string =>
      s
        .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g, 'T')
        .replace(/«[^»]*»|:r[0-9a-z]+:/g, 'ID')
        .replace(/style="([^"]*)"/g, (_m, v: string) => `style="${v.replace(/\s+/g, '').replace(/;$/, '')}"`);
    const bundle = await sampleBundle('perdido');
    const built = doc(renderToStaticMarkup(<App initial={{ kind: 'shown', bundle, sampleNote: perdido.note }} mode="direct" askVoices={async () => ({})} />)).querySelector('.results')!.outerHTML;
    expect(norm(failed.results)).toBe(norm(built));
  });
});
