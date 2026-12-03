// Spec 04 task 4.4: the static site asks the function for model text when it answers (04:8).
import { BANNED_WORDS, buildLetter, chooseText, type Finding, letterText, type RecordBundle } from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, MODEL_NOTE, PRIVACY_NOTE, PRIVACY_NOTE_SERVER, TEMPLATE_NOTE, TEMPLATE_NOTE_DIRECT } from '../src/App.tsx';
import { cspFor } from '../app/layout.tsx';
import { ADDRESS_FIELDS, fetchWords, markPanel, MODEL_MARK, modelWrote, wordsItems, wordsUrl } from '../src/words-client.ts';
import { sampleBundle } from './helpers.ts';

const FN = 'https://abc123.lambda-url.us-east-1.on.aws';

function render(bundle: RecordBundle | null, opts: { serverUrl?: string; words?: Record<string, string>; mode?: 'direct' | 'server' } = {}): Document {
  const initial = bundle ? { kind: 'shown' as const, bundle, sampleNote: null } : { kind: 'idle' as const };
  const html = renderToStaticMarkup(<App initial={initial} mode={opts.mode ?? 'direct'} serverUrl={opts.serverUrl ?? ''} initialWords={opts.words ?? {}} />);
  return new JSDOM(`<!doctype html><html><body>${html}</body></html>`).window.document;
}

/** A plain rewording of a hazard line that keeps every number, date and scope word. */
function reword(f: Finding): string {
  const m = /^The FEMA National Risk Index \(([^)]+)\) rates this census tract (.+) for (.+)\.$/.exec(f.line);
  if (!m) throw new Error(`not a hazard line: ${f.line}`);
  return `For this census tract, the FEMA National Risk Index (${m[1]}) gives a rating of ${m[2]} for ${m[3]}.`;
}

async function hazard(): Promise<{ b: RecordBundle; f: Finding; good: string }> {
  const b = await sampleBundle('perdido');
  const f = b.findings.find((x) => x.kind === 'hazard')!;
  const good = reword(f);
  expect(chooseText(good, f.line, f.record, f.scope, f.source)).toBe(good);
  return { b, f, good };
}

describe('where the page asks for model text', () => {
  it('04:8.1 the server version asks its own route; the static site asks the function only when given one', () => {
    expect(wordsUrl('server', '')).toBe('/api/words');
    expect(wordsUrl('direct', '')).toBeNull();
    expect(wordsUrl('direct', FN)).toBe(`${FN}/api/words`);
    expect(wordsUrl('direct', `${FN}/`)).toBe(`${FN}/api/words`);
    expect(wordsUrl('direct', 'http://abc123.lambda-url.us-east-1.on.aws')).toBeNull();
  });
});

describe('what the page sends', () => {
  it('04:8.3 the items carry no address part: street_address, zip_code and locality are left out', async () => {
    const b = await sampleBundle('example-ny');
    const sl = b.findings.find((f) => f.kind === 'service-line')!;
    expect(Object.keys(sl.record)).toEqual(expect.arrayContaining(['street_address', 'zip_code']));
    const items = wordsItems(b.findings);
    expect(items).toHaveLength(b.findings.length);
    for (const i of items) for (const k of ADDRESS_FIELDS) expect(Object.keys(i.record)).not.toContain(k);
    const text = JSON.stringify(items);
    expect(text).not.toMatch(/EXAMPLE AVE/i);
    expect(text).not.toContain(String(sl.record.zip_code));
    expect(items.find((i) => i.id === sl.id)!.record.sl_category).toBe(sl.record.sl_category);
  });
});

describe('the fallback', () => {
  const findings = [{ id: 'hazard:HRCN', source: 'nri', scope: 'tract', line: 'x', record: {} }] as unknown as Finding[];

  it('04:8.2 a network error, an error status, a reply that is not words, or no reply in time gives no model text', async () => {
    const thrown = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect(await fetchWords(`${FN}/api/words`, findings, thrown as never)).toEqual({});
    const status = async () => new Response('{"words":{"hazard:HRCN":"y"}}', { status: 503 });
    expect(await fetchWords(`${FN}/api/words`, findings, status as never)).toEqual({});
    const odd = async () => new Response('[1,2]', { status: 200 });
    expect(await fetchWords(`${FN}/api/words`, findings, odd as never)).toEqual({});
    const late = (_u: string, init: RequestInit) =>
      new Promise<Response>((_r, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    expect(await fetchWords(`${FN}/api/words`, findings, late as never, 20)).toEqual({});
  });

  it('04:8.2 keeps only string words for the ids it asked about, and sends no credentials', async () => {
    let init: RequestInit | undefined;
    const ok = async (_u: string, i: RequestInit) => {
      init = i;
      return Response.json({ words: { 'hazard:HRCN': 'y', other: 'z', 'hazard:HAIL': 3 } });
    };
    expect(await fetchWords(`${FN}/api/words`, findings, ok as never)).toEqual({ 'hazard:HRCN': 'y' });
    expect(init?.credentials).toBe('omit');
    expect(init?.method).toBe('POST');
  });

  it('04:8.2 with no function URL, or before the function answers, the page shows the template lines', async () => {
    const { b, f } = await hazard();
    const plain = render(b);
    expect(plain.body.textContent).toContain(TEMPLATE_NOTE_DIRECT);
    expect(plain.body.textContent).toContain(f.line);
    const waiting = render(b, { serverUrl: FN });
    expect(waiting.body.textContent).toContain(f.line);
    expect(waiting.querySelectorAll('.model-mark')).toHaveLength(0);
    expect(waiting.body.textContent).not.toContain(TEMPLATE_NOTE_DIRECT);
  });
});

describe('model lines on the page', () => {
  it('P04.1: 04:8.4 H5 for any text the function sends, the shown line passes the model check or is the template line', async () => {
    const { b, f } = await hazard();
    fc.assert(
      fc.property(fc.string({ maxLength: 160 }), (sent) => {
        const doc = render(b, { serverUrl: FN, words: { [f.id]: sent } });
        const checked = chooseText(sent, f.line, f.record, f.scope, f.source);
        const lines = [...doc.querySelectorAll('.list li p:first-of-type')].map((p) => p.textContent);
        expect(lines).toContain(checked);
        if (checked === f.line) expect(doc.querySelectorAll('.model-mark')).toHaveLength(0);
      }),
      { numRuns: 60 },
    );
  });

  it('04:8.5 each model line is marked in the ghost list and the letter on screen; the copied letter has no mark', async () => {
    const { b, f, good } = await hazard();
    const doc = render(b, { serverUrl: FN, words: { [f.id]: good } });
    const text = doc.body.textContent ?? '';
    expect(text).toContain(good);
    expect(text).toContain(MODEL_NOTE);
    expect(text).not.toMatch(BANNED_WORDS);
    expect(text).not.toMatch(/[\u2013\u2014!]/);
    const ghostItem = [...doc.querySelectorAll('.list li')].find((li) => li.textContent?.includes(good))!;
    expect(ghostItem.querySelector('.model-mark')?.textContent).toBe(MODEL_MARK);
    const letterMarks = doc.querySelectorAll('#letter .model-mark');
    expect(letterMarks).toHaveLength(1);
    expect(letterMarks[0]!.classList.contains('no-print')).toBe(true);
    expect(doc.querySelectorAll('.model-mark')).toHaveLength(2);
    const copied = letterText(buildLetter(b, b.claims, (x) => chooseText(x.id === f.id ? good : undefined, x.line, x.record, x.scope, x.source)));
    expect(copied).toContain(good);
    expect(copied).not.toContain(MODEL_MARK);
  });

  it('04:8.5 the source panel of a model line ends with the mark; other panels are unchanged', async () => {
    const { b, f, good } = await hazard();
    const panel = { item: f, notes: ['raised by'] };
    expect(markPanel(panel, b.findings, { [f.id]: good })?.notes).toEqual(['raised by', MODEL_MARK]);
    expect(markPanel(panel, b.findings, {})).toBe(panel);
    expect(markPanel(null, b.findings, { [f.id]: good })).toBeNull();
  });

  it('04:8.5 modelWrote is true only for checked model text that differs from the template', async () => {
    const { f, good } = await hazard();
    expect(modelWrote({ [f.id]: good }, f)).toBe(true);
    expect(modelWrote({}, f)).toBe(false);
    expect(modelWrote({ [f.id]: f.line }, f)).toBe(false);
    expect(modelWrote({ [f.id]: `${good} It was 1999.` }, f)).toBe(false);
  });

  it('04:8.2 after the function answered with no usable text, the note says the lines are from templates', async () => {
    const { b } = await hazard();
    const doc = render(b, { serverUrl: FN, words: {} });
    expect(doc.body.textContent).not.toContain(MODEL_NOTE);
    expect(TEMPLATE_NOTE).toBe('The ghost lines are written from templates.');
  });
});

describe('privacy note and CSP', () => {
  it('04:8.6 with a function URL the privacy note says the records go to it without the address', () => {
    expect(render(null, { serverUrl: FN }).body.textContent).toContain(PRIVACY_NOTE_SERVER);
    expect(render(null, { serverUrl: FN }).body.textContent).toContain(PRIVACY_NOTE);
    expect(render(null).body.textContent).not.toContain(PRIVACY_NOTE_SERVER);
    expect(PRIVACY_NOTE_SERVER).toContain('without the address');
    expect(PRIVACY_NOTE_SERVER).not.toMatch(BANNED_WORDS);
  });

  it('04:8.7 connect-src allows the function origin only when one is given', () => {
    const connect = (csp: string) => csp.split('; ').find((d) => d.startsWith('connect-src'))!;
    expect(connect(cspFor(''))).not.toContain('lambda-url');
    expect(connect(cspFor(`${FN}/`))).toContain(` ${FN}`);
    expect(connect(cspFor(`${FN}/`))).not.toContain(`${FN}/`);
    expect(connect(cspFor('http://abc123.lambda-url.us-east-1.on.aws'))).not.toContain('lambda-url');
  });
});
