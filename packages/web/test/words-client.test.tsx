// Spec 04 task 4.4: the static site asks the function for model text when it answers (04:8).
// Spec 06 requirement 7 turned the model text into one voice line per ghost; the record lines stay the templates.
import { BANNED_WORDS, checkVoice, type Finding, type RecordBundle } from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, MODEL_NOTE, PRIVACY_NOTE, PRIVACY_NOTE_SERVER, TEMPLATE_NOTE, TEMPLATE_NOTE_DIRECT } from '../src/App.tsx';
import { cspFor } from '../app/layout.tsx';
import { ADDRESS_FIELDS, fetchVoices, MODEL_MARK, wordsItems, wordsUrl } from '../src/words-client.ts';
import { sampleBundle } from './helpers.ts';

const FN = 'https://abc123.lambda-url.us-east-1.on.aws';

function render(bundle: RecordBundle | null, opts: { serverUrl?: string; words?: Record<string, string>; mode?: 'direct' | 'server' } = {}): Document {
  const initial = bundle ? { kind: 'shown' as const, bundle, sampleNote: null } : { kind: 'idle' as const };
  const html = renderToStaticMarkup(<App initial={initial} mode={opts.mode ?? 'direct'} serverUrl={opts.serverUrl ?? ''} initialVoices={opts.words ?? {}} />);
  return new JSDOM(`<!doctype html><html><body>${html}</body></html>`).window.document;
}

const GOOD = 'I tug at the shutters when the hurricane comes in.';

async function hazard(): Promise<{ b: RecordBundle; f: Finding }> {
  const b = await sampleBundle('perdido');
  return { b, f: b.findings.find((x) => x.id === 'hazard:HRCN')! };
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
    expect(items.find((i) => i.id === sl.id)!.name).toBe('The Pipe Keeper');
  });
});

describe('the fallback', () => {
  const findings = [{ id: 'hazard:HRCN', source: 'nri', scope: 'tract', line: 'x', record: {} }] as unknown as Finding[];

  it('04:8.2 a network error, an error status, a reply that is not words, or no reply in time gives no model text', async () => {
    const thrown = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect(await fetchVoices(`${FN}/api/words`, findings, thrown as never)).toEqual({});
    const status = async () => new Response('{"items":[{"id":"hazard:HRCN","voice":"I wait."}]}', { status: 503 });
    expect(await fetchVoices(`${FN}/api/words`, findings, status as never)).toEqual({});
    const odd = async () => new Response('[1,2]', { status: 200 });
    expect(await fetchVoices(`${FN}/api/words`, findings, odd as never)).toEqual({});
    const late = (_u: string, init: RequestInit) =>
      new Promise<Response>((_r, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    expect(await fetchVoices(`${FN}/api/words`, findings, late as never, 20)).toEqual({});
  });

  it('04:8.2 keeps only string voice lines for the ids it asked about, and sends no credentials', async () => {
    let init: RequestInit | undefined;
    const ok = async (_u: string, i: RequestInit) => {
      init = i;
      return Response.json({ items: [{ id: 'hazard:HRCN', voice: 'I wait.' }, { id: 'other', voice: 'I wait.' }, { id: 'hazard:HAIL', voice: 3 }] });
    };
    expect(await fetchVoices(`${FN}/api/words`, findings, ok as never)).toEqual({ 'hazard:HRCN': 'I wait.' });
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
  it('P04.1: 04:8.4 H5 for any text the function sends, the record line shown is the template line, and a voice line shows only when it passes the voice check', async () => {
    const { b, f } = await hazard();
    fc.assert(
      fc.property(fc.oneof(fc.string({ maxLength: 160 }), fc.constant(GOOD), fc.constant(`${GOOD} It was 1999.`)), (sent) => {
        const doc = render(b, { serverUrl: FN, words: { [f.id]: sent } });
        const li = [...doc.querySelectorAll('.list li')].find((x) => x.querySelector('.link-btn')?.textContent === 'The Shutter Puller')!;
        const record = li.querySelector('p:last-of-type')!.cloneNode(true) as Element;
        for (const t of record.querySelectorAll('.tip')) t.remove();
        expect(record.textContent).toBe(f.line);
        const voice = li.querySelector('.voice-line em')?.textContent ?? null;
        expect(voice === null ? true : checkVoice(voice, 'HRCN') && voice === sent.trim()).toBe(true);
        expect(voice !== null).toBe(checkVoice(sent, 'HRCN'));
        if (voice === null) expect(doc.querySelectorAll('.model-mark')).toHaveLength(0);
      }),
      { numRuns: 60 },
    );
  });

  it('04:8.5 each voice line is marked in the ghost list; the letter holds no model text and no mark', async () => {
    const { b, f } = await hazard();
    const doc = render(b, { serverUrl: FN, words: { [f.id]: GOOD } });
    const text = doc.body.textContent ?? '';
    expect(text).toContain(GOOD);
    expect(text).toContain(MODEL_NOTE);
    expect(MODEL_NOTE).not.toMatch(BANNED_WORDS);
    expect(text).not.toMatch(/[\u2013\u2014!]/);
    const ghostItem = [...doc.querySelectorAll('.list li')].find((li) => li.textContent?.includes(GOOD))!;
    expect(ghostItem.querySelector('.model-mark')?.textContent).toBe(MODEL_MARK);
    expect(doc.querySelectorAll('#letter .model-mark')).toHaveLength(0);
    expect(doc.querySelector('#letter')?.textContent).not.toContain(GOOD);
    expect(doc.querySelectorAll('.model-mark')).toHaveLength(1);
  });

  it('04:8.2 after the function answered with no usable text, the note says the lines are from templates', async () => {
    const { b } = await hazard();
    const doc = render(b, { serverUrl: FN, words: {} });
    expect(doc.body.textContent).not.toContain(MODEL_NOTE);
    expect(doc.body.textContent).toContain(TEMPLATE_NOTE);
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
