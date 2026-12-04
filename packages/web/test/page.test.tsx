// Spec 02 tasks 3.1 and 3.2, spec 03 task 4.1: the rendered page, axe-core and contrast.
import { readFileSync } from 'node:fs';
import { BANNED_WORDS, type RecordBundle } from '@what-haunts/records';
import axe from 'axe-core';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, NEW_HERE_LINE, PRIVACY_NOTE, TEMPLATE_NOTE_DIRECT } from '../src/App.tsx';
import { EPA_COUNT_CITE } from '../src/opening.ts';
import { SAMPLES } from '../src/samples.ts';
import { sampleBundle } from './helpers.ts';

function render(bundle: RecordBundle | null, mode: 'direct' | 'server' = 'direct', note: string | null = null): string {
  const initial = bundle ? { kind: 'shown' as const, bundle, sampleNote: note } : { kind: 'idle' as const };
  return renderToStaticMarkup(<App initial={initial} mode={mode} />);
}

function dom(html: string): JSDOM {
  return new JSDOM(`<!doctype html><html lang="en"><head><title>What Haunts This House</title></head><body>${html}</body></html>`, { pretendToBeVisual: true });
}

async function axeViolations(html: string): Promise<string[]> {
  const d = dom(html);
  const w = d.window as unknown as Window & typeof globalThis;
  const g = globalThis as Record<string, unknown>;
  const saved = { window: g.window, document: g.document, Node: g.Node, Element: g.Element };
  Object.assign(g, { window: w, document: w.document, Node: w.Node, Element: w.Element });
  try {
    const r = await axe.run(w.document.documentElement, { rules: { 'color-contrast': { enabled: false } } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.length}`);
  } finally {
    Object.assign(g, saved);
  }
}

describe('first screen', () => {
  // Spec 06 requirement 3 replaced the framing line of 02:1.1 with the cited number block (first-screen.test.tsx).
  it('02:1.1 to 02:1.5 the opening, the field, the strip, the samples and the privacy note', () => {
    const html = render(null);
    const doc = dom(html).window.document;
    expect(doc.querySelector('.big-number')?.textContent).toBe('4 million');
    expect(doc.body.textContent).toContain(EPA_COUNT_CITE);
    expect(doc.querySelector('label[for="address"]')?.textContent).toBe('US street address');
    expect(doc.querySelector('.newhere p')?.textContent).toBe(NEW_HERE_LINE);
    for (const s of SAMPLES) expect(doc.body.textContent).toContain(s.button);
    expect(doc.body.textContent).toContain(PRIVACY_NOTE);
    expect(render(null, 'server')).not.toContain(PRIVACY_NOTE);
  });
});

describe('shown house', () => {
  it('02:3.6 (design sprint) the ghosts and quiet rooms list, the text equivalent of the house, sits in one closed section after the room cards', async () => {
    const doc = dom(render(await sampleBundle('perdido'))).window.document;
    const lists = doc.querySelectorAll('details.record-list');
    expect(lists).toHaveLength(1);
    const d = lists[0]!;
    expect(d.hasAttribute('open')).toBe(false);
    expect(d.querySelector('summary')?.textContent).toBe('Every ghost and quiet room, as a list');
    expect([...d.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(expect.arrayContaining(['Ghosts', 'Quiet rooms']));
    expect(doc.querySelector('.rooms')!.compareDocumentPosition(d) & 4).toBe(4);
    expect(d.querySelector('table.checked')).toBeNull();
  });  it('P02.2: P02.3: every ghost has its name and line as its label; no banned word, dash or exclamation mark', async () => {
    for (const id of ['perdido', 'example-ny'] as const) {
      const b = await sampleBundle(id);
      const doc = dom(render(b)).window.document;
      const ghosts = [...doc.querySelectorAll('button.ghost')];
      expect(ghosts).toHaveLength(b.findings.length);
      b.findings.forEach((f, i) => expect(ghosts[i]!.getAttribute('aria-label')).toContain(f.line));
      for (const it of [...b.findings, ...b.quietRooms]) expect(it.link.startsWith('https://')).toBe(true);
      const text = doc.body.textContent ?? '';
      expect(text).not.toMatch(BANNED_WORDS);
      expect(text).not.toMatch(/[\u2013\u2014!]/);
      expect(text).toContain(TEMPLATE_NOTE_DIRECT);
      expect(text).toContain('Questions to ask before you sign');
      expect(doc.querySelectorAll('.tip-btn').length).toBeGreaterThanOrEqual(5);
    }
  });
  it('02:5.1 the flood sentence shows only with the flag; 03:2.1 the water request only with a service line ghost', async () => {
    const b = await sampleBundle('perdido');
    expect(render(b)).not.toContain('requires flood insurance');
    expect(render({ ...b, floodInsuranceStatement: true })).toContain('requires flood insurance');
    expect(render(b)).not.toContain('To the water system');
    expect(render(await sampleBundle('example-ny'))).toContain('To the water system');
  });
});

describe('accessibility', () => {
  it('02:7.6 axe-core finds no violations before a lookup and after each sample', async () => {
    expect(await axeViolations(render(null))).toEqual([]);
    for (const id of ['perdido', 'example-ny'] as const) {
      const s = SAMPLES.find((x) => x.id === id)!;
      expect(await axeViolations(render(await sampleBundle(id), 'direct', s.note))).toEqual([]);
    }
  });

  it('02:7.4 text colours meet 4.5:1 in both themes', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
    const block = (sel: string): Record<string, string> => {
      const m = new RegExp(`${sel.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(css)!;
      return Object.fromEntries([...m[1]!.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1]!, x[2]!]));
    };
    const lum = (hex: string): number => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string): number => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    for (const theme of [block(':root'), { ...block(':root'), ...block(':root.night') }]) {
      for (const [fg, bg] of [['text', 'bg'], ['text', 'panel'], ['muted', 'bg'], ['muted', 'panel'], ['accent', 'bg'], ['accent', 'panel'], ['accent-text', 'accent']] as const) {
        expect(ratio(theme[fg]!, theme[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
      // 06:10.3: card borders are soft now; fields and buttons keep a 3:1 edge with --control.
      expect(ratio(theme.control!, theme.bg!)).toBeGreaterThanOrEqual(3);
    }
  });
});
