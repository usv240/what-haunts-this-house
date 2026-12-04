// WCAG 2.2 contrast for each colour pair the page uses (spec 06 requirement 10).
// Reads the tokens from packages/web/app/globals.css, light from :root and night from :root.night.
// Usage: node scripts/contrast.ts      prints every pair with its ratio, and exits 1 if one is under its floor.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export type Tokens = Record<string, string>;

/** The custom properties of one block, `--name: #rrggbb`. */
function block(css: string, selector: string): Tokens {
  const esc = selector.replace(/[.]/g, '\\.');
  const m = new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`).exec(css);
  if (!m) throw new Error(`No ${selector} block in the CSS.`);
  return Object.fromEntries([...m[1]!.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)].map((x) => [x[1]!, x[2]!.toLowerCase()]));
}

/** Light is :root; night is :root with :root.night on top. */
export function themes(css: string): { light: Tokens; night: Tokens } {
  const light = block(css, ':root');
  return { light, night: { ...light, ...block(css, ':root.night') } };
}

export function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

export function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

/** Hue in degrees and HSL saturation from 0 to 1. */
export function hueSat(hex: string): { hue: number; sat: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { hue: 0, sat: 0 };
  const sat = d / (1 - Math.abs(2 * l - 1));
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { hue, sat };
}

/** A violet or purple: hue from 250 to 320 degrees with visible saturation. */
export const isViolet = (hex: string): boolean => {
  const { hue, sat } = hueSat(hex);
  return sat > 0.15 && hue >= 250 && hue <= 320;
};

export interface Pair {
  fg: string;
  bg: string;
  /** The lowest ratio allowed. */
  min: number;
  /** The highest ratio allowed, for the soft card borders. */
  max?: number;
  use: string;
}

export const PAIRS: readonly Pair[] = [
  { fg: 'text', bg: 'bg', min: 4.5, use: 'body text on the page ground' },
  { fg: 'text', bg: 'panel', min: 4.5, use: 'body text on a card' },
  { fg: 'muted', bg: 'bg', min: 4.5, use: 'grey text on the page ground' },
  { fg: 'muted', bg: 'panel', min: 4.5, use: 'grey text on a card' },
  { fg: 'accent', bg: 'bg', min: 4.5, use: 'links on the page ground' },
  { fg: 'accent', bg: 'panel', min: 4.5, use: 'links on a card' },
  { fg: 'accent-text', bg: 'accent', min: 4.5, use: 'primary button and room numbers' },
  { fg: 'focus', bg: 'bg', min: 3, use: 'focus ring on the page ground' },
  { fg: 'focus', bg: 'panel', min: 3, use: 'focus ring on a card' },
  { fg: 'control', bg: 'bg', min: 3, use: 'field and button borders on the page ground' },
  { fg: 'control', bg: 'panel', min: 3, use: 'field and button borders on a card' },
  { fg: 'lit-edge', bg: 'panel', min: 3, use: 'quiet and counted card edges, doorstep border' },
  { fg: 'line', bg: 'panel', min: 1.2, max: 1.6, use: 'soft card borders on a card' },
  { fg: 'line', bg: 'bg', min: 1.15, max: 1.6, use: 'soft card borders on the page ground' },
];

export interface Row extends Pair {
  theme: 'light' | 'night';
  ratio: number;
  ok: boolean;
}

export function table(css: string): Row[] {
  const t = themes(css);
  const rows: Row[] = [];
  for (const theme of ['light', 'night'] as const) {
    for (const p of PAIRS) {
      const a = t[theme][p.fg];
      const b = t[theme][p.bg];
      if (!a || !b) throw new Error(`Token --${!a ? p.fg : p.bg} is missing in the ${theme} theme.`);
      const r = ratio(a, b);
      rows.push({ ...p, theme, ratio: r, ok: r >= p.min && (p.max === undefined || r <= p.max) });
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const css = readFileSync(new URL('../packages/web/app/globals.css', import.meta.url), 'utf8');
  const rows = table(css);
  const t = themes(css);
  for (const r of rows) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.theme.padEnd(5)} --${r.fg} ${t[r.theme][r.fg]} on --${r.bg} ${t[r.theme][r.bg]}: ${r.ratio.toFixed(2)}:1 (${r.use})`);
  process.exitCode = rows.every((r) => r.ok) ? 0 : 1;
}
