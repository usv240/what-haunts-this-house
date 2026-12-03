// Model text for the ghost lines, from our own route or, on the static site, from the function URL (spec 04 requirement 8).
import { chooseText, type Finding, type RecordFields, type WordsItem } from '@what-haunts/records';

/** The function URL the static build was given in WHTH_SERVER_URL, or '' for none. */
export const SERVER_URL: string = process.env.NEXT_PUBLIC_WHTH_SERVER_URL ?? '';

/** 04:8.5: the mark next to each line a model wrote. */
export const MODEL_MARK = 'Written by a model.';

/** 04:8.3: record fields that hold part of an address. They are never sent for model text. */
export const ADDRESS_FIELDS = ['street_address', 'zip_code', 'locality'] as const;

/** 04:8.2: how long the page waits for model text. */
export const WORDS_WAIT_MS = 8_000;

/** The https origin of a function URL, or null when the value is not one. */
export function httpsOrigin(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

/** 04:8.1: where to ask for model text, or null when there is nowhere to ask. */
export function wordsUrl(mode: 'direct' | 'server', serverUrl: string): string | null {
  if (mode === 'server') return '/api/words';
  const origin = httpsOrigin(serverUrl);
  return origin === null ? null : `${origin}/api/words`;
}

/** 04:8.3: one item per finding, with the address fields left out of its record. */
export function wordsItems(findings: readonly Finding[]): WordsItem[] {
  return findings.map((f) => {
    const record: Record<string, RecordFields[string]> = {};
    for (const [k, v] of Object.entries(f.record)) if (!(ADDRESS_FIELDS as readonly string[]).includes(k)) record[k] = v;
    return { id: f.id, source: f.source, scope: f.scope, line: f.line, record };
  });
}

/** 04:8.2: model text by finding id. Any failure, of any kind, gives {} and the page keeps its template lines. */
export async function fetchWords(url: string, findings: readonly Finding[], fetchFn: typeof fetch = fetch, waitMs = WORDS_WAIT_MS): Promise<Record<string, string>> {
  if (findings.length === 0) return {};
  const ids = new Set(findings.map((f) => f.id));
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), waitMs);
  try {
    const res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      signal: ctl.signal,
      body: JSON.stringify({ items: wordsItems(findings) }),
    });
    if (!res.ok) return {};
    const json: unknown = await res.json();
    const words = typeof json === 'object' && json !== null && !Array.isArray(json) ? (json as { words?: unknown }).words : undefined;
    if (typeof words !== 'object' || words === null || Array.isArray(words)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(words)) if (ids.has(k) && typeof v === 'string') out[k] = v;
    return out;
  } catch {
    return {};
  } finally {
    clearTimeout(t);
  }
}

/** 04:8.4 and 04:8.5: the line shown for a finding, and whether a model wrote it. */
export function shownLine(words: Readonly<Record<string, string>>, f: Finding): string {
  return chooseText(words[f.id], f.line, f.record, f.scope, f.source);
}

export function modelWrote(words: Readonly<Record<string, string>>, f: Finding): boolean {
  return words[f.id] !== undefined && shownLine(words, f) !== f.line;
}

/** 04:8.5: a source panel for a line a model wrote ends with the mark. Any other panel is returned as it is. */
export function markPanel<P extends { item: { id: string }; notes: string[] }>(panel: P | null, findings: readonly Finding[], words: Readonly<Record<string, string>>): P | null {
  if (panel === null) return null;
  const f = findings.find((x) => x.id === panel.item.id);
  return f && modelWrote(words, f) ? { ...panel, notes: [...panel.notes, MODEL_MARK] } : panel;
}
