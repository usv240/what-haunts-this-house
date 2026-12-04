// Design sprint, Dec 4, 2026: each ghost's form comes from its hazard (design steering; spec 02 requirement 7).
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DRAWN_FORMS, formBody, GhostForm } from '../src/Ghost.tsx';
import { motionFor } from '../src/rooms.ts';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

describe('ghost forms', () => {
  it('02:7.1 the lead line, flood, radon, wildfire, hurricane, wind, earthquake, hail and lightning ghosts each have their own body', () => {
    const motions = [
      motionFor({ kind: 'service-line' }),
      motionFor({ kind: 'flood-zone' }),
      motionFor({ kind: 'radon' }),
      ...(['WFIR', 'HRCN', 'TRND', 'ERQK', 'HAIL', 'LTNG'] as const).map((hazard) => motionFor({ kind: 'hazard', hazard })),
    ];
    expect(new Set(motions).size).toBe(motions.length);
    for (const m of motions) expect(DRAWN_FORMS).toContain(m);
    const bodies = motions.map(formBody);
    expect(new Set(bodies).size).toBe(bodies.length);
  });

  it('02:7.1 every form keeps the ghost body, two eyes and a mouth, and stays hidden from assistive technology', () => {
    for (const m of [...DRAWN_FORMS, 'm-drift']) {
      const html = renderToStaticMarkup(<GhostForm motion={m} />);
      expect(html).toContain('aria-hidden="true"');
      expect(html.match(/class="ghost-body"/g)).toHaveLength(1);
      expect(html.match(/class="ghost-eye"/g)).toHaveLength(2);
      expect(html).toContain('class="ghost-mouth"');
    }
  });

  it('02:7.1 the falling drop, the water, the cellar breath and the hail move, and reduced motion stops every animation', () => {
    for (const sel of ['.drop.fall', '.water .wave', '.breath circle', '.hail .stone']) {
      expect(css).toMatch(new RegExp(`${sel.replace(/\./g, '\\.')}[^{]*\\{[^}]*animation:`));
    }
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{\s*animation: none !important;/);
  });
});
