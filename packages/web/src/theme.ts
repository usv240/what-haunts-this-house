// The remembered theme (spec 06 requirement 4.6, design section 8, P06.8). Pure, apart from browserStorage.
// One key, holding only "night" or "light". A first visit, a missing store or any other value reads as light.

export type Theme = 'night' | 'light';
export const THEME_KEY = 'whth-theme';

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readTheme(s: ThemeStorage | null | undefined): Theme {
  if (!s) return 'light';
  try {
    return s.getItem(THEME_KEY) === 'night' ? 'night' : 'light';
  } catch {
    return 'light';
  }
}

export function writeTheme(s: ThemeStorage | null | undefined, t: Theme): void {
  if (!s) return;
  try {
    s.setItem(THEME_KEY, t === 'night' ? 'night' : 'light');
  } catch {
    // Storage can be full or blocked. The theme still switches for this visit.
  }
}

export const nextTheme = (t: Theme): Theme => (t === 'night' ? 'light' : 'night');

/** The button names the theme it switches to. */
export const themeLabel = (t: Theme): 'Night' | 'Day' => (t === 'night' ? 'Day' : 'Night');

/** The browser's localStorage, or null on the server or when the browser refuses it. */
export function browserStorage(): ThemeStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
