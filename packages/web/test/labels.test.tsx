// Spec 06 task 6.1: labels that tell the truth (requirement 6) and the attic tally (P06.6).
import type { DeclarationSummary, RecordBundle } from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { House } from '../src/House.tsx';
import { completeLine } from '../src/progress.ts';
import { SourcePanel } from '../src/SourcePanel.tsx';
import { TALLY_PX_AT_1440, tallyMarks } from '../src/tally.ts';
import { panelFor, viewModel } from '../src/view.ts';
import { sampleBundle } from './helpers.ts';

const doc = (html: string): Document => new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
const page = (b: RecordBundle): Document => doc(renderToStaticMarkup(<App initial={{ kind: 'shown', bundle: b, sampleNote: null }} mode="direct" />));

/** The Perdido bundle with n distinct declarations, from 1953 on, and the attic record to match. */
async function withDeclarations(n: number): Promise<RecordBundle> {
  const b = await sampleBundle('perdido');
  const declarations: DeclarationSummary[] = Array.from({ length: n }, (_, i) => ({
    disasterNumber: 4000 - i,
    incidentType: 'Hurricane',
    title: 'HURRICANE',
    date: `${2026 - (i % 70)}-01-0${1 + (i % 9)}`,
  }));
  return {
    ...b,
    letterFacts: n === 0 ? b.letterFacts.filter((f) => f.kind !== 'disaster-history') : b.letterFacts.map((f) => (f.kind === 'disaster-history' ? { ...f, declarations, record: { ...f.record, count: n } } : f)),
    quietRooms: b.quietRooms.map((q) => (q.kind === 'disaster-history' ? { ...q, record: n === 0 ? { count: 0 } : { ...q.record, count: n } } : q)),
  };
}

/** Text with the toggletip buttons left out. */
function plain(el: Element): string {
  const c = el.cloneNode(true) as Element;
  for (const t of c.querySelectorAll('.tip')) t.remove();
  return (c.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** The list under a heading of the results. */
function listUnder(d: Document, heading: string): Element | null {
  const h = [...d.querySelectorAll('.results h2')].find((x) => x.textContent === heading);
  let el = h?.nextElementSibling ?? null;
  while (el && el.tagName !== 'OL' && el.tagName !== 'H2') el = el.nextElementSibling;
  return el && el.tagName === 'OL' ? el : null;
}

describe('the attic tally', () => {
  it('P06.6: for any disaster declarations record, the number of tally marks drawn equals the number of distinct declarations', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 160 }), async (n) => {
        const b = await withDeclarations(n);
        const d = doc(renderToStaticMarkup(<House vm={viewModel(b)} onOpen={() => undefined} />));
        const marks = d.querySelectorAll('svg .mark');
        expect(marks).toHaveLength(n);
        // Grouped by fives: every fifth mark is the cross stroke over four.
        expect(d.querySelectorAll('svg .mark.cross')).toHaveLength(Math.floor(n / 5));
        expect(tallyMarks(n)).toHaveLength(n);
      }),
      { numRuns: 60 },
    );
  });

  it('06:6.1 each mark is at least 6 px wide at 1440 px for up to 60 declarations, and the marks are drawn still', () => {
    for (const n of [1, 5, 27, 39, 60]) {
      const marks = tallyMarks(n);
      const verticals = marks.filter((m) => !m.cross);
      for (const m of verticals) expect(m.pitch * TALLY_PX_AT_1440).toBeGreaterThanOrEqual(6);
      // No two marks share a spot.
      expect(new Set(marks.map((m) => `${m.x1},${m.y1},${m.cross}`)).size).toBe(n);
    }
  });
});

describe('labels that tell the truth', () => {
  it('06:6.1 the disaster declarations are never called quiet: the attic card, the lists, the panel, the checked table and the last line', async () => {
    const b = await sampleBundle('perdido');
    const d = page(b);
    const attic = [...d.querySelectorAll('.room-card')].find((c) => c.querySelector('h3')?.textContent?.includes('Attic'))!;
    expect(attic.textContent).toContain('Disaster declarations: 39, from 1998 to 2026');
    expect(attic.textContent).not.toMatch(/quiet/i);
    expect(attic.classList.contains('quiet')).toBe(false);
    expect(listUnder(d, 'Quiet rooms')!.textContent).not.toContain('Disaster declarations');
    const counted = listUnder(d, 'Counted in the attic')!;
    expect(counted.textContent).toContain('Disaster declarations: 39, from 1998 to 2026');
    expect(plain(counted)).toContain('FEMA lists 39 federal disaster declarations for this parish.');
    const row = [...d.querySelectorAll('.checked tr')].find((r) => r.textContent?.includes('disaster'))!;
    expect(row.textContent).not.toMatch(/quiet/i);
    const vm = viewModel(b);
    const key = vm.counted[0]!.key;
    const p = panelFor(vm, key, (f) => f.line, null)!;
    expect(p.title).toBe('Disaster declarations: 39, from 1998 to 2026');
    const panel = doc(renderToStaticMarkup(<SourcePanel panel={p} onClose={() => undefined} />)).body.textContent ?? '';
    expect(panel).not.toMatch(/quiet/i);
    for (const el of d.querySelectorAll('main *')) {
      if (el.children.length === 0 && el.textContent?.includes('Disaster declarations')) expect(el.closest('li, section')?.textContent ?? '').not.toMatch(/disaster declarations[^.]*quiet/i);
    }
    expect(completeLine(b)).toBe('The house is complete, with 5 ghosts, 15 quiet rooms and 39 disaster declarations counted in the attic.');
  });

  it('06:6.1 a county with no declarations says so in the attic, still not quiet, with no marks', async () => {
    const b = await withDeclarations(0);
    const d = page(b);
    const attic = [...d.querySelectorAll('.room-card')].find((c) => c.querySelector('h3')?.textContent?.includes('Attic'))!;
    expect(attic.textContent).toContain('Disaster declarations: 0');
    expect(attic.textContent).not.toMatch(/quiet/i);
    expect(d.querySelectorAll('svg .mark')).toHaveLength(0);
  });

  it('06:6.2 each ghost in the list states its rating once, and the "Raised by" sentence is only in the source panel', async () => {
    for (const id of ['perdido', 'example-ny'] as const) {
      const b = await sampleBundle(id);
      const d = page(b);
      const list = listUnder(d, 'Ghosts')!;
      expect(list.textContent).not.toContain('Raised by');
      for (const c of d.querySelectorAll('.room-card')) expect(c.textContent).not.toContain('Raised by');
      const vm = viewModel(b);
      for (const g of vm.ghosts) {
        const li = [...list.querySelectorAll(':scope > li')].find((x) => x.querySelector('.link-btn')?.textContent === g.name)!;
        const rating = typeof g.item.record.rating === 'string' ? g.item.record.rating : null;
        if (rating) expect((li.textContent ?? '').split(rating).length - 1).toBe(1);
        const p = panelFor(vm, g.key, (f) => f.line, null)!;
        expect(p.notes).toContain(g.raisedBy);
      }
    }
  });

  it('06:6.3 no "Terms:" row and no orphan "i" line; each "i" sits on the word it defines, with no space before the punctuation after it', async () => {
    for (const [id, n] of [['perdido', 39], ['example-ny', 27]] as const) {
      const d = page(await sampleBundle(id));
      const results = d.querySelector('.results')!;
      expect(results.textContent).not.toContain('Terms:');
      // No paragraph that holds only terms and their "i" buttons.
      for (const p of results.querySelectorAll('p')) {
        const c = p.cloneNode(true) as Element;
        for (const t of c.querySelectorAll('.term')) t.remove();
        if (p.querySelector('.term')) expect((c.textContent ?? '').trim(), p.outerHTML).not.toBe('');
      }
      for (const term of results.querySelectorAll('.term')) {
        const after = term.nextSibling?.textContent ?? '';
        expect(after, term.outerHTML).not.toMatch(/^\s+[.,;:]/);
      }
      const html = results.innerHTML;
      expect(html).not.toMatch(/<\/span><\/span> [.,;:]/);
      const terms = [...results.querySelectorAll('.term')].map((t) => t.querySelector('.tip-btn')?.getAttribute('aria-label'));
      expect(terms).toContain('About disaster declaration');
      expect(terms).toContain('About community water system');
      if (id === 'example-ny') {
        expect(terms).toContain('About service line');
        expect(terms).toContain('About radon zone');
      } else expect(terms).toContain('About NFIP claim');
      // The word the "i" defines is inside the term, in the sentence.
      const dd = [...results.querySelectorAll('.term')].find((t) => t.querySelector('.tip-btn')?.getAttribute('aria-label') === 'About disaster declaration')!;
      expect(dd.firstChild?.textContent).toBe('disaster declarations');
      expect(plain(dd.closest('p')!)).toContain(`FEMA lists ${n} federal disaster declarations`);
    }
  });
});
