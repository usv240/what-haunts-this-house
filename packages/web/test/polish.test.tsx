// Spec 06 task 8.1: palette, type scale, press feedback, hover gating, panel entrance (requirement 10).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isViolet, table, themes } from '../../../scripts/contrast.ts';
import { metadata, OG_IMAGE, viewport } from '../app/layout.tsx';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

interface Rule {
  selector: string;
  body: string;
  /** The @media conditions the rule sits in, outermost first. */
  media: string[];
}

/** A small walker: every style rule with its selector, its body and the @media blocks around it. */
function rules(source: string): Rule[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Rule[] = [];
  const stack: { head: string; start: number }[] = [];
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      const head = text.slice(from, i).trim();
      stack.push({ head, start: i + 1 });
      from = i + 1;
    } else if (ch === '}') {
      const top = stack.pop();
      if (!top) continue;
      const inner = text.slice(top.start, i);
      if (!top.head.startsWith('@') && !stack.some((s) => s.head.startsWith('@keyframes'))) {
        out.push({ selector: top.head, body: inner.includes('{') ? '' : inner, media: stack.filter((s) => s.head.startsWith('@media')).map((s) => s.head) });
      }
      from = i + 1;
    }
  }
  // The heads above are the text since the last brace, which can include declarations before a nested block.
  return out.map((r) => ({ ...r, selector: r.selector.split(';').pop()!.trim() }));
}

const all = rules(css);
const HOVER_MEDIA = '@media (hover: hover) and (pointer: fine)';
const SCALE = [16, 20, 25, 31, 39];

describe('06:10 polish', () => {
  it('06:10.4 the palette comes from the subject and holds no violet', () => {
    const { light, night } = themes(css);
    expect(light).toMatchObject({ bg: '#f3efe6', text: '#1d2230', accent: '#5b4636' });
    expect(night.accent).toBe('#e8a33d');
    for (const hex of [...css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map((m) => m[0].toLowerCase())) {
      const full = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;
      expect(isViolet(full), `${hex} is a violet`).toBe(false);
    }
    expect(css.toLowerCase()).not.toContain('#5a3a9e');
  });

  it('06:10.3 every text pair is at least 4.5:1, borders and the focus ring at least 3:1, card borders soft', () => {
    for (const r of table(css)) expect(r.ok, `${r.theme} --${r.fg} on --${r.bg}: ${r.ratio.toFixed(2)}:1, wanted ${r.min}${r.max ? ` to ${r.max}` : ' or more'}`).toBe(true);
  });

  it('06:10.3 one type scale with a ratio of 1.25 from 16 px; grey text is 16 px or more', () => {
    const px = (v: string): number | null => {
      const m = /^([\d.]+)(px|rem)$/.exec(v.trim());
      return m ? Math.round(Number(m[1]) * (m[2] === 'rem' ? 16 : 1)) : null;
    };
    const base = all.find((r) => r.selector.includes('html') && /font-size/.test(r.body));
    expect(base?.body).toMatch(/font-size:\s*16px/);
    let sized = 0;
    for (const r of all) {
      const m = /(?:^|;)\s*font-size:\s*([^;]+)/.exec(r.body);
      if (!m) continue;
      sized++;
      const v = m[1]!.trim();
      if (v.startsWith('clamp(') || v === 'inherit') continue;
      // Text drawn inside the house scales with the drawing, so it is not on the page scale.
      if (/street-label|marker text/.test(r.selector)) continue;
      expect(SCALE, `${r.selector} font-size ${v}`).toContain(px(v));
    }
    expect(sized).toBeGreaterThan(15);
    for (const r of all.filter((x) => /color:\s*var\(--muted\)/.test(x.body))) {
      const m = /font-size:\s*([^;]+)/.exec(r.body);
      if (m) expect(px(m[1]!), `${r.selector} grey text`).toBeGreaterThanOrEqual(16);
    }
  });

  it('06:10.1 buttons press to 0.97 with named transitions, never transition: all, and no transition on focus', () => {
    expect(css).not.toMatch(/transition(?:-property)?:\s*all\b/);
    const btn = all.find((r) => r.selector === '.btn');
    expect(btn?.body).toContain('transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1), background-color 160ms ease-out');
    const press = all.filter((r) => r.selector.includes(':active') && /transform:\s*scale\(0\.97\)/.test(r.body));
    expect(press.length).toBeGreaterThan(0);
    expect(press.some((r) => r.selector.includes('.btn'))).toBe(true);
    // A key press never animates: the press scale skips focus-visible buttons.
    for (const r of press) for (const s of r.selector.split(',')) expect(s, 'press rule').toContain(':not(:focus-visible)');
    for (const r of all.filter((x) => x.selector.includes(':focus-visible'))) expect(r.body).not.toMatch(/transition/);
  });

  it('06:10.2 hover styles apply only under (hover: hover) and (pointer: fine)', () => {
    const hovers = all.filter((r) => r.selector.includes(':hover'));
    expect(hovers.length).toBeGreaterThan(0);
    for (const r of hovers) expect(r.media, r.selector).toContain(HOVER_MEDIA);
  });

  it('06:10.5 the source panel enters with a 200 ms fade and a scale from 0.96, and the ghosts pause while it is open', () => {
    const kf = /@keyframes panel-in\s*\{([\s\S]*?)\n\}/.exec(css);
    expect(kf?.[1]).toMatch(/from\s*\{[^}]*opacity:\s*0;[^}]*transform:\s*scale\(0\.96\)/);
    const open = all.find((r) => r.selector.includes('.panel[open]'));
    expect(open?.body).toMatch(/animation:\s*panel-in 200ms cubic-bezier\(0\.23, 1, 0\.32, 1\)/);
    const pause = all.find((r) => r.selector.includes(':has(dialog[open])') && r.selector.includes('.ghost-svg'));
    expect(pause?.body).toMatch(/animation-play-state:\s*paused/);
    // Reduced motion stops every animation, the panel's included.
    const reduce = all.find((r) => r.media.includes('@media (prefers-reduced-motion: reduce)') && r.selector.startsWith('*'));
    expect(reduce?.body).toMatch(/animation:\s*none !important/);
  });

  it('06:10 the page carries an Open Graph image, a large Twitter card and a theme colour', () => {
    expect(OG_IMAGE).toBe('https://usv240.github.io/what-haunts-this-house/og-house.png');
    const og = metadata.openGraph as { title?: string; description?: string; images?: { url: string; width: number; height: number }[] };
    expect(og.title).toBe('What Haunts This House');
    expect(og.description).toBeTruthy();
    expect(og.images?.[0]).toMatchObject({ url: OG_IMAGE, width: 1200, height: 630 });
    expect((metadata.twitter as { card?: string }).card).toBe('summary_large_image');
    expect(viewport.themeColor).toBeTruthy();
    // The image is a 1200 by 630 PNG under public, made by the visual check's browser.
    const png = readFileSync(new URL('../public/og-house.png', import.meta.url));
    expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
