// Spec 06 task 4.1: the first screen (requirements 3 and 4) and the theme store (P06.8).
import { readFileSync } from 'node:fs';
import { BANNED_WORDS } from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, PRIVACY_NOTE, PRIVACY_NOTE_SERVER } from '../src/App.tsx';
import { LCRR_LINE, LCRR_LINK, NY_ONLY_FIRST_SCREEN, POPULATION_LINE } from '../src/explain.ts';
import {
  CDC_LINE,
  CDC_LINK,
  COST_LINE,
  COST_LINK,
  EPA_COUNT,
  EPA_COUNT_CITE,
  EPA_COUNT_LINE,
  EPA_COUNT_LINK,
  HOUSE_LINE,
  MOVERS_LINE,
  MOVERS_LINK,
  PAGE_LINE,
  PERSONAL_CITE,
  PERSONAL_LINE,
  PERSONAL_LINK,
  FIELD_CITE,
  FIELD_LINE,
  FIELD_LINK,
} from '../src/opening.ts';
import { SAMPLES } from '../src/samples.ts';
import { TERMS } from '../src/terms.ts';
import { nextTheme, readTheme, THEME_KEY, themeLabel, type ThemeStorage, writeTheme } from '../src/theme.ts';
import { sampleBundle } from './helpers.ts';

function page(mode: 'direct' | 'server' = 'direct', serverUrl = ''): Document {
  const html = renderToStaticMarkup(<App initial={{ kind: 'idle' }} mode={mode} serverUrl={serverUrl} />);
  return new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
}

/** The element whose own text (with its children) contains the string, deepest first. */
function holder(doc: Document, text: string): Element {
  const all = [...doc.querySelectorAll('main *')].filter((e) => (e.textContent ?? '').includes(text));
  const el = all.find((e) => ![...e.children].some((c) => (c.textContent ?? '').includes(text)));
  if (!el) throw new Error(`not found: ${text}`);
  return el;
}

const before = (a: Element, b: Element): boolean => (a.compareDocumentPosition(b) & 4) !== 0;
const linkOf = (el: Element): string | null => el.closest('p, li, figcaption')?.querySelector('a')?.getAttribute('href') ?? null;
/** Text with the toggletip buttons left out. */
function plain(el: Element): string {
  const c = el.cloneNode(true) as Element;
  for (const t of c.querySelectorAll('.tip')) t.remove();
  return (c.textContent ?? '').replace(/\s+/g, ' ').trim();
}
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

describe('one strong number first (requirement 3)', () => {
  it('06:3.1 the first screen opens with "4 million" at display size and the cited EPA line', () => {
    const doc = page();
    const main = doc.querySelector('main')!;
    const opening = main.firstElementChild!;
    expect(opening.classList.contains('opening')).toBe(true);
    const big = opening.querySelector('.big-number')!;
    expect(big.textContent).toBe('4 million');
    expect(EPA_COUNT).toBe('4 million');
    expect(EPA_COUNT_LINE).toBe('lead service lines across the US, EPA estimates. A service line is the pipe that brings water from the main in the street into a building.');
    expect(EPA_COUNT_CITE).toBe('EPA, 7th Drinking Water Infrastructure Needs Survey and Assessment, page updated May 20, 2026');
    expect(EPA_COUNT_LINK).toBe('https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment');
    expect(plain(opening.querySelector('.number-line')!)).toBe(EPA_COUNT_LINE);
    const cite = [...opening.querySelectorAll('a')].find((a) => a.getAttribute('href') === EPA_COUNT_LINK)!;
    expect(cite.textContent).toBe(EPA_COUNT_CITE);
    // Display size: a clamp from about 61 to 96 px.
    expect(css).toMatch(/\.big-number\s*\{[^}]*font-size:\s*clamp\(61px,[^;]+,\s*96px\)/);
    // Spec 07 revision: only the personal statement comes before the number in main.
    const first = [...main.querySelectorAll('*')].find((e) => e.children.length === 0 && (e.textContent ?? '').trim() !== '');
    expect(first?.closest('.personal')).not.toBeNull();
  });

  it("06:3.2 under it, the CDC sentence on a child's blood lead, cited, then what this page does", () => {
    const doc = page();
    expect(CDC_LINE).toBe("Even low levels of lead in a child's blood are linked to developmental delays, difficulty learning and behavior problems, CDC says.");
    expect(PAGE_LINE).toBe('This page shows what the public records say about an address before you sign.');
    expect(CDC_LINK).toBe('https://www.cdc.gov/lead-prevention/about/index.html');
    const cdc = holder(doc, CDC_LINE);
    expect(doc.querySelector(`.opening a[href="${CDC_LINK}"]`)).not.toBeNull();
    expect(before(doc.querySelector('.big-number')!, cdc)).toBe(true);
    expect(before(cdc, holder(doc, PAGE_LINE)) || cdc === holder(doc, PAGE_LINE)).toBe(true);
  });

  it('06:3.3 just below, the movers share and the replacement cost, each cited', () => {
    const doc = page();
    expect(MOVERS_LINE).toBe('11.6 percent of people in the US moved to a different home in 2025.');
    expect(MOVERS_LINK).toBe('https://www.census.gov/topics/population/migration/guidance/acs-1yr.html');
    expect(COST_LINE).toBe('Replacing the customer-owned part of a lead service line costs $1,920 to $5,400, median $3,273, EPA estimates.');
    expect(COST_LINK).toBe('https://www.govinfo.gov/content/pkg/FR-2024-10-30/html/2024-23549.htm');
    const movers = holder(doc, MOVERS_LINE);
    const cost = holder(doc, COST_LINE);
    expect(doc.querySelector(`.opening a[href="${MOVERS_LINK}"]`)?.textContent).toContain('American Community Survey 2025');
    expect(doc.querySelector(`.opening a[href="${COST_LINK}"]`)?.textContent).toContain('89 FR 86418, Oct 30, 2024');
    expect(before(holder(doc, PAGE_LINE), movers)).toBe(true);
    expect(before(movers, cost) || movers === cost).toBe(true);
    expect(movers.closest('.reach')).not.toBeNull();
  });

  it('06:3.4 (spec 07 revision) the address form and the two sample buttons come after the reach lines', () => {
    const doc = page();
    const form = doc.querySelector('form.lookup')!;
    expect(before(holder(doc, COST_LINE), form)).toBe(true);
    const buttons = [...doc.querySelectorAll('.samples button')];
    expect(buttons.map((b) => b.textContent)).toEqual(SAMPLES.map((s) => s.button));
    expect(before(form, buttons[0]!)).toBe(true);
    const text = doc.querySelector('.opening')!.textContent ?? '';
    expect(text).not.toMatch(BANNED_WORDS);
    expect(text).not.toMatch(/[\u2010-\u2015\u2212!]/);
  });
});

describe('spec 07: the opening order', () => {
  it('07:1.1 the personal statement comes first, word for word from personal-lines.md line 3, with its cited source', () => {
    const doc = page();
    expect(PERSONAL_LINE).toBe(
      "New York's water systems have not yet identified the material of over two million service lines. Families buying there deserve to know before signing.",
    );
    expect(PERSONAL_CITE).toBe('New York State Lead Service Line Inventory: 2,013,360 lines not yet identified, counted Dec 3, 2026');
    expect(PERSONAL_LINK).toBe('https://health.data.ny.gov/d/j63k-4n92');
    const opening = doc.querySelector('main .opening')!;
    const personal = opening.firstElementChild!;
    expect(personal.classList.contains('personal')).toBe(true);
    expect(personal.textContent).toContain(PERSONAL_LINE);
    expect(personal.querySelector('a')?.getAttribute('href')).toBe(PERSONAL_LINK);
    expect(personal.querySelector('a')?.textContent).toBe(PERSONAL_CITE);
    expect(doc.querySelectorAll('.personal')).toHaveLength(1);
  });

  it('07:1.2 the order is personal line, display number, CDC line, field study result, reach, then the address form', () => {
    const doc = page();
    expect(FIELD_LINE).toBe("In this project's field study of 50 public buildings, the house was drawn for 48, with a median of 2.0 seconds to the house.");
    expect(FIELD_LINK).toBe('https://github.com/usv240/what-haunts-this-house/blob/main/docs/field-study.md');
    const field = holder(doc, FIELD_LINE);
    expect(linkOf(field)).toBe(FIELD_LINK);
    expect(field.closest('p')?.querySelector('a')?.textContent).toBe(FIELD_CITE);
    const seq = [doc.querySelector('.personal')!, doc.querySelector('.big-number')!, holder(doc, CDC_LINE), field, holder(doc, MOVERS_LINE), doc.querySelector('form.lookup')!];
    for (let i = 1; i < seq.length; i++) expect(before(seq[i - 1]!, seq[i]!), String(i)).toBe(true);
    const text = doc.querySelector('.opening')!.textContent ?? '';
    expect(text).not.toMatch(BANNED_WORDS);
    expect(text).not.toMatch(/[\u2010-\u2015\u2212!]/);
  });

  it('07:1.3 the field study line matches docs/field-study.md', () => {
    const study = readFileSync(new URL('../../../docs/field-study.md', import.meta.url), 'utf8');
    expect(study).toContain('| Houses drawn | 48 of 50 (96 percent)');
    expect(study).toContain('| Median time to the house | 2.0 s');
    const head = readFileSync(new URL('../../../docs/headline.md', import.meta.url), 'utf8');
    expect(head.replace(/,/g, '')).toContain('2013360');
  });
});

describe('the house is the first screen (requirement 4)', () => {
  it('06:4.1 before any lookup the empty, unlit house is drawn, with its line, and the form on its front door', async () => {
    const doc = page();
    const house = doc.querySelector('.opening .first-house')!;
    expect(house.querySelector('svg.house-svg')).not.toBeNull();
    expect(house.querySelectorAll('button.ghost, .marker, .room.lit, .mark')).toHaveLength(0);
    expect(HOUSE_LINE).toBe('Type an address and the records move in.');
    expect(house.textContent).toContain(HOUSE_LINE);
    const door = doc.querySelector('.house-col .doorstep')!;
    expect(door.querySelector('form.lookup')).not.toBeNull();
    expect(before(house, door)).toBe(true);
    expect(house.parentElement).toBe(door.parentElement);
    // One id per document: the empty drawing does not reuse the results drawing's gradient ids.
    const ids = [...doc.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    // After a lookup, the results house still appears.
    const b = await sampleBundle('perdido');
    const shown = renderToStaticMarkup(<App initial={{ kind: 'shown', bundle: b, sampleNote: null }} mode="direct" />);
    const d2 = new JSDOM(`<body>${shown}</body>`).window.document;
    expect(d2.querySelector('.results .house')).not.toBeNull();
    expect(d2.querySelector('.opening .first-house')).not.toBeNull();
    const ids2 = [...d2.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids2).size).toBe(ids2.length);
  });

  it('06:4.2 the three New here steps sit beside the house at wide widths and under the form at narrow ones', () => {
    const doc = page();
    const steps = doc.querySelectorAll('.opening .newhere li');
    expect([...steps].map((s) => s.textContent)).toEqual([
      'Type an address, or open a sample.',
      'Open each ghost to see its record and the public source it came from.',
      'Read the questions to ask before you sign, and copy or print them.',
    ]);
    expect(before(doc.querySelector('form.lookup')!, doc.querySelector('.newhere')!)).toBe(true);
    // Narrow: one column, the form area before the steps. Wide: the steps in the left column, beside the house column.
    expect(css).toMatch(/\.opening\s*\{[^}]*grid-template-areas:[^;]*'act act'[^;]*'new new'/);
    expect(css).toMatch(/@media \(min-width: 900px\)\s*\{\s*\.opening\s*\{[^}]*grid-template-areas:[^;]*'new col'/);
  });

  it('06:4.3 the fine print sits in one closed details section under the form', () => {
    for (const [mode, url] of [['direct', ''], ['direct', 'https://abc.lambda-url.us-east-1.on.aws'], ['server', '']] as const) {
      const doc = page(mode, url);
      const all = doc.querySelectorAll('.opening details');
      expect(all).toHaveLength(1);
      const d = all[0]!;
      expect(d.hasAttribute('open')).toBe(false);
      expect(d.querySelector('summary')?.textContent).toBe('What this page reads and keeps');
      expect(before(doc.querySelector('form.lookup')!, d)).toBe(true);
      const inside = d.textContent ?? '';
      for (const s of [NY_ONLY_FIRST_SCREEN, LCRR_LINE, POPULATION_LINE]) expect(inside).toContain(s);
      expect(d.querySelector(`a[href="${LCRR_LINK}"]`)).not.toBeNull();
      expect(inside.includes(PRIVACY_NOTE)).toBe(mode === 'direct');
      expect(inside.includes(PRIVACY_NOTE_SERVER)).toBe(mode === 'direct' && url !== '');
      // Nothing of the fine print is left outside it.
      const outside = [...doc.querySelectorAll('.opening p')].filter((p) => !p.closest('details')).map((p) => p.textContent ?? '');
      for (const s of [NY_ONLY_FIRST_SCREEN, POPULATION_LINE, PRIVACY_NOTE]) expect(outside.some((t) => t.includes(s))).toBe(false);
    }
  });

  it('06:4.4 the number, the house and the address field come first in the opening, for the visual check at 1440 by 900 and 390 by 844', () => {
    const doc = page();
    const order = ['.big-number', '.first-house', '#address'].map((s) => doc.querySelector(s)!);
    expect(order.every(Boolean)).toBe(true);
    expect(before(order[0]!, order[1]!) && before(order[1]!, order[2]!)).toBe(true);
    const check = readFileSync(new URL('../../../scripts/visual-check.ts', import.meta.url), 'utf8');
    expect(check).toContain('06:4.4');
    expect(check).toMatch(/390[^\n]*844/);
  });

  it('06:4.5 the first screen has an "i" button for lead service line, census tract, flood zone and radon zone, on the word', () => {
    const doc = page();
    const opening = doc.querySelector('.opening')!;
    for (const t of ['lead service line', 'census tract', 'flood zone', 'radon zone'] as const) {
      expect(opening.querySelector(`button.tip-btn[aria-label="About ${t}"]`), t).not.toBeNull();
      expect(TERMS[t]).toBeTruthy();
      expect(TERMS[t]).not.toMatch(BANNED_WORDS);
      expect(TERMS[t]).not.toMatch(/[\u2010-\u2015\u2212!]/);
    }
    // No space between a toggletip and the punctuation after it.
    expect(opening.innerHTML).not.toMatch(/<\/span><\/span>\s+[.,;:)]/);
  });

  it('06:4.6 the first visit is light; the theme button names the next theme, shows its state, and is remembered under one key', () => {
    const doc = page();
    const btn = doc.querySelector('button.night-btn')!;
    expect(btn.textContent).toBe('Night');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(themeLabel('light')).toBe('Night');
    expect(themeLabel('night')).toBe('Day');
    expect(THEME_KEY).toBe('whth-theme');
    expect(readTheme(null)).toBe('light');
    const map = new Map<string, string>();
    const s: ThemeStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
    expect(readTheme(s)).toBe('light');
    writeTheme(s, nextTheme(readTheme(s)));
    expect(readTheme(s)).toBe('night');
    expect([...map]).toEqual([['whth-theme', 'night']]);
    map.set('whth-theme', 'purple');
    expect(readTheme(s)).toBe('light');
    const broken: ThemeStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(readTheme(broken)).toBe('light');
    expect(() => writeTheme(broken, 'night')).not.toThrow();
  });
});

describe('the theme store', () => {
  it('P06.8: for any sequence of toggles and any stored start value, the store writes only "night" or "light", under one key', () => {
    fc.assert(
      fc.property(fc.option(fc.string(), { nil: undefined }), fc.array(fc.boolean(), { maxLength: 30 }), (start, steps) => {
        const writes: [string, string][] = [];
        const map = new Map<string, string>();
        if (start !== undefined) map.set(THEME_KEY, start);
        const s: ThemeStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => (writes.push([k, v]), void map.set(k, v)) };
        let t = readTheme(s);
        expect(['night', 'light']).toContain(t);
        for (const toggle of steps) {
          if (toggle) {
            t = nextTheme(t);
            writeTheme(s, t);
          } else t = readTheme(s);
        }
        for (const [k, v] of writes) {
          expect(k).toBe(THEME_KEY);
          expect(['night', 'light']).toContain(v);
        }
        expect(new Set(writes.map((w) => w[0])).size).toBeLessThanOrEqual(1);
        if (writes.length) expect(readTheme(s)).toBe(t);
      }),
    );
  });
});
