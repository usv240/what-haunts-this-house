// Voice lines for the ghosts, from our own route or, on the static site, from the function URL (spec 04 requirement 8,
// spec 06 requirement 7). The record lines and the letter are always the templates; only the voice lines come from the model.
import { checkVoice, type Finding, type RecordFields, voiceKeyFor, type WordsItem } from '@what-haunts/records';
import { ghostName } from './rooms.ts';

/** The function URL the static build was given in WHTH_SERVER_URL, or '' for none. */
export const SERVER_URL: string = process.env.NEXT_PUBLIC_WHTH_SERVER_URL ?? '';

/** 04:8.5, 06:7.1: the mark right after each voice line. */
export const MODEL_MARK = 'Written by a model.';

/** 06:7.6: said once in the live region while the words call runs. */
export const VOICES_LINE = 'The ghosts are finding their voices.';

/** 04:8.3: record fields that hold part of an address. They are never sent to the model. */
export const ADDRESS_FIELDS = ['street_address', 'zip_code', 'locality'] as const;

/** 04:8.2: how long the page waits for the voice lines. */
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

/** 04:8.1: where to ask for voice lines, or null when there is nowhere to ask. */
export function wordsUrl(mode: 'direct' | 'server', serverUrl: string): string | null {
  if (mode === 'server') return '/api/words';
  const origin = httpsOrigin(serverUrl);
  return origin === null ? null : `${origin}/api/words`;
}

/** 04:8.3: one item per finding, with the ghost's name and the address fields left out of its record. */
export function wordsItems(findings: readonly Finding[]): WordsItem[] {
  return findings.map((f) => {
    const record: Record<string, RecordFields[string]> = {};
    for (const [k, v] of Object.entries(f.record)) if (!(ADDRESS_FIELDS as readonly string[]).includes(k)) record[k] = v;
    return { id: f.id, source: f.source, scope: f.scope, line: f.line, record, name: ghostName(f) };
  });
}

/** 06:7.2: the voice line for a finding when it passes the check here too, else null. */
export function voiceFor(voices: Readonly<Record<string, string>>, f: Pick<Finding, 'id' | 'record'>): string | null {
  const v = voices[f.id];
  const key = voiceKeyFor(f);
  return typeof v === 'string' && key !== null && checkVoice(v, key) ? v.trim() : null;
}

/**
 * 06:7.1, 06:7.2, 06:7.5: voice lines by finding id, each checked again here. Any failure, of any kind,
 * gives {} and the ghosts stay silent.
 */
export async function fetchVoices(url: string, findings: readonly Finding[], fetchFn: typeof fetch = fetch, waitMs = WORDS_WAIT_MS): Promise<Record<string, string>> {
  if (findings.length === 0) return {};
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
    const items = typeof json === 'object' && json !== null && !Array.isArray(json) ? (json as { items?: unknown }).items : undefined;
    if (!Array.isArray(items)) return {};
    const out: Record<string, string> = {};
    for (const it of items) {
      if (typeof it !== 'object' || it === null) continue;
      const { id, voice } = it as { id?: unknown; voice?: unknown };
      const f = findings.find((x) => x.id === id);
      if (!f || typeof voice !== 'string') continue;
      const ok = voiceFor({ [f.id]: voice }, f);
      if (ok !== null) out[f.id] = ok;
    }
    return out;
  } catch {
    return {};
  } finally {
    clearTimeout(t);
  }
}
