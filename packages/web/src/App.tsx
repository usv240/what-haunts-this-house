'use client';
// The page (spec 02 requirements 1 to 8, spec 03 requirement 4).
import {
  type Finding,
  FLOOD_VIEWER_LABEL,
  FLOOD_VIEWER_LINK,
  loadClaimsForLetter,
  type ProgressEvent,
  type ProgressSource,
  realClock,
  type RecordBundle,
  type RecordsResponse,
  ownCheckLine,
} from '@what-haunts/records';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { liveClient, MODE, type RecordsClient } from './clients.ts';
import { LCRR_LABEL, LCRR_LINE, LCRR_LINK, NY_ONLY_FIRST_SCREEN, POPULATION_LINE, POPULATION_LINK, POPULATION_LINK_LABEL } from './explain.ts';
import { HEADLINE } from './headline.ts';
import { EmptyHouse, FloodNoteText, House } from './House.tsx';
import { Letter } from './Letter.tsx';
import {
  CDC_CITE,
  CDC_LINE,
  CDC_LINK,
  COST_CITE,
  COST_LINE,
  COST_LINK,
  EPA_COUNT,
  EPA_COUNT_CITE,
  EPA_COUNT_LINE,
  EPA_COUNT_LINK,
  HOUSE_LINE,
  MOVERS_CITE,
  MOVERS_LINE,
  MOVERS_LINK,
  PAGE_LINE,
  PERSONAL_CITE,
  PERSONAL_LINE,
  PERSONAL_LINK,
  FIELD_CITE,
  FIELD_LINE,
  FIELD_LINK,
} from './opening.ts';
import {
  applyRow,
  canRetry,
  completeLine,
  failedRows,
  lineFor,
  LOOKUP_START,
  retryLabel,
  ROW_WORDS,
  SAMPLE_START,
  say,
  SOURCE_NAMES,
  startRows,
  type StatusRow,
} from './progress.ts';
import { runSample, sampleService, SAMPLES, type Sample, stagedMs } from './samples.ts';
import { PIPE_CHOICES, type PipeChoiceId, pipeTestOffered } from './pipe-test.ts';
import { PipeTest } from './PipeTest.tsx';
import { type PanelItem, SourcePanel } from './SourcePanel.tsx';
import { browserStorage, nextTheme, readTheme, type Theme, themeLabel, writeTheme } from './theme.ts';
import { T, TermText } from './Toggletip.tsx';
import type { Term } from './terms.ts';
import { panelFor, viewModel, withClaims } from './view.ts';
import { fetchVoices, MODEL_MARK, SERVER_URL, voiceFor, VOICES_LINE, wordsUrl } from './words-client.ts';

export type Phase =
  | { kind: 'idle' }
  /** 06:5.2: one status row per source, and the bundle built from the sources that have answered so far. */
  | { kind: 'loading'; label: string; sampleNote: string | null; rows: StatusRow[]; partial: RecordBundle | null }
  | { kind: 'refused'; message: string }
  | { kind: 'shown'; bundle: RecordBundle; sampleNote: string | null };

/** Design sprint: one sentence in place of three numbered cards (craft-floor: no section numbers, no same-size cards). */
export const NEW_HERE_LINE = 'Type an address or open a sample, press any ghost for its record and its public source, then copy or print the questions to ask before you sign.';

export const PRIVACY_NOTE =
  'In this version your browser asks each public source directly. Each source sees what it is asked, such as the address or the point, and your network address. This page keeps no cookies and no logs. It stores one thing in this browser: your choice of the day or night theme.';
export const PRIVACY_NOTE_SERVER =
  'When our server on AWS answers, the page also sends it the records behind each ghost, without the address, so a model on Amazon Bedrock can write one short line for each ghost to say. The server sees your network address. Its log keeps no address, ZIP code or network address.';
export const TEMPLATE_NOTE_DIRECT = 'The ghost lines are written from templates. The model step runs only on the server version.';
export const TEMPLATE_NOTE = 'The ghost lines are written from templates.';
export const MODEL_NOTE = `Some ghosts speak one line in their own voice, written by a model on Amazon Bedrock and marked "${MODEL_MARK.replace(/\.$/, '')}". Each passed a check for no numbers, no hazard but its own and at most 90 characters. The record lines and the letter are written from templates, never by the model.`;

/** 06:6.3: the terms whose "i" sits on their word in a line of this kind. */
function termsFor(kind: string): Term[] {
  if (kind === 'service-line') return ['service line', 'galvanized requiring replacement'];
  if (kind === 'radon') return ['radon zone'];
  return [];
}

export function App({
  initial = { kind: 'idle' },
  mode = MODE,
  serverUrl = SERVER_URL,
  initialVoices = {},
  askVoices,
}: {
  initial?: Phase;
  mode?: 'direct' | 'server';
  serverUrl?: string;
  /** 06:7.1: voice lines by finding id, for a page rendered with them. */
  initialVoices?: Record<string, string>;
  /** Asks for the voice lines in place of the words route, for samples too. A test seam. */
  askVoices?: (findings: readonly Finding[]) => Promise<Record<string, string>>;
}): React.JSX.Element {
  const [phase, setPhase] = useState<Phase>(initial);
  // 06:5.5: what the polite live region has said in this lookup, each line once.
  const [said, setSaid] = useState<string[]>(initial.kind === 'loading' ? [initial.label] : []);
  const [retrying, setRetrying] = useState<ProgressSource | null>(null);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [address, setAddress] = useState('');
  const [panelKey, setPanelKey] = useState<string | null>(null);
  const [voices, setVoices] = useState<Record<string, string>>(initialVoices);
  // 06:9.3: the Pipe Test answer, in React state only. Never stored, never sent.
  const [pipeAnswer, setPipeAnswer] = useState<PipeChoiceId | null>(null);
  const askAt = wordsUrl(mode, serverUrl);
  const ask = askVoices ?? (askAt === null ? null : (f: readonly Finding[]) => fetchVoices(askAt, f));
  const run = useRef(0);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  /** The client of the current lookup: the live one, or the sample's recorded replies. */
  const active = useRef<RecordsClient | null>(null);
  /** A retry pressed while the lookup still runs: asked as soon as the bundle arrives. */
  const queued = useRef<ProgressSource | null>(null);

  // 06:4.6: light on a first visit; the stored choice is read after the page loads, so the server markup stays light.
  useEffect(() => {
    setTheme(readTheme(browserStorage()));
  }, []);
  useEffect(() => {
    if (theme !== null) document.documentElement.classList.toggle('night', theme === 'night');
  }, [theme]);
  const shown: Theme = theme ?? 'light';
  const toggleTheme = (): void => {
    const t = nextTheme(shown);
    setTheme(t);
    writeTheme(browserStorage(), t);
  };

  /** 06:5.1 to 06:5.5: one event lights its room, moves its row and says its step once. */
  const onEvent = useCallback((id: number, e: ProgressEvent): void => {
    if (id !== run.current) return;
    setPhase((p) => (p.kind === 'loading' ? { ...p, rows: applyRow(p.rows, e), partial: e.partial ?? p.partial } : p));
    const line = lineFor(e);
    if (line !== null) setSaid((s) => say(s, line));
  }, []);

  /** 06:5.2: asks one failed source again and shows the merged bundle. */
  const askAgain = useCallback((b: RecordBundle, source: ProgressSource, id: number): void => {
    const client = active.current ?? liveClient();
    const name = SOURCE_NAMES[source];
    setRetrying(source);
    setSaid((s) => say(s, `Asking ${name.replace(/^The /, 'the ')} again.`));
    client.retrySource(source, b).then(
      (nb) => {
        if (id !== run.current) return;
        setPhase((p) => (p.kind === 'shown' ? { ...p, bundle: nb } : p));
        setRetrying(null);
        const row = nb.checked.find((c) => c.source === source);
        setSaid((s) => say(s, row && row.result !== 'failed' ? `${name} answered when asked again.` : `${name} still did not answer.`));
      },
      () => {
        if (id === run.current) setRetrying(null);
      },
    );
  }, []);

  const show = useCallback(
    (r: RecordsResponse, sampleNote: string | null, id: number, live: boolean): void => {
      if (id !== run.current) return;
      if (r.state === 'refused') {
        setPhase({ kind: 'refused', message: r.message });
        return;
      }
      setPhase({ kind: 'shown', bundle: r.bundle, sampleNote });
      setSaid((s) => say(s, completeLine(r.bundle)));
      setVoices({});
      requestAnimationFrame(() => resultsRef.current?.focus());
      const again = queued.current;
      queued.current = null;
      if (again !== null) {
        if (r.bundle.checked.some((c) => c.source === again && c.result === 'failed')) askAgain(r.bundle, again, id);
        else setRetrying(null);
      }
      const zip5 = r.bundle.place.zip5;
      if (live && r.bundle.claims.state === 'pending' && zip5) {
        const client = active.current ?? liveClient();
        loadClaimsForLetter((z) => client.claims(z), realClock, zip5).then((claims) => {
          if (id !== run.current) return;
          setPhase((p) => (p.kind === 'shown' ? { ...p, bundle: withClaims(p.bundle, claims) } : p));
        });
      }
      // 06:7.5, 06:7.6: the ghosts find their voices, said once; a failed, slow or refused call leaves them silent.
      if ((live || askVoices !== undefined) && ask !== null && r.bundle.findings.length > 0) {
        setSaid((s) => say(s, VOICES_LINE));
        ask(r.bundle.findings).then(
          (v) => {
            if (id === run.current) setVoices(v);
          },
          () => undefined,
        );
      }
    },
    [ask, askVoices, askAgain],
  );

  const begin = (label: string, sampleNote: string | null): number => {
    const id = ++run.current;
    queued.current = null;
    setRetrying(null);
    setPanelKey(null);
    setPipeAnswer(null);
    setPhase({ kind: 'loading', label, sampleNote, rows: startRows(), partial: null });
    setSaid([label]);
    return id;
  };

  const lookUp = (e: React.FormEvent): void => {
    e.preventDefault();
    const id = begin(LOOKUP_START, null);
    const client = liveClient();
    active.current = client;
    // The server version sends no progress, so its rows go from reading to final when the bundle arrives.
    client.lookup(address, { onProgress: (ev) => onEvent(id, ev) }).then(
      (r) => show(r, null, id, true),
      () => show({ state: 'refused', message: 'The records could not be read. Please try again.' }, null, id, true),
    );
  };

  const sample = (s: Sample): void => {
    setAddress('');
    const id = begin(SAMPLE_START, s.note);
    // 06:5.3: the recorded replies come back one by one, so the house wakes up offline too.
    const svc = sampleService(s, undefined, stagedMs(s));
    active.current = svc;
    runSample(s, undefined, { onProgress: (ev) => onEvent(id, ev) }, svc).then((r) => show(r, s.note, id, false));
  };

  const retry = (source: ProgressSource): void => {
    if (retrying !== null) return;
    if (phase.kind === 'loading') {
      queued.current = source;
      setRetrying(source);
      return;
    }
    if (phase.kind === 'shown') askAgain(phase.bundle, source, run.current);
  };

  const bundle = phase.kind === 'shown' ? phase.bundle : null;
  const partial = phase.kind === 'loading' ? phase.partial : null;
  const vm = bundle ? viewModel(bundle) : partial ? viewModel(partial) : null;
  const shownPlace = bundle?.place ?? partial?.place ?? null;
  const rows: StatusRow[] =
    phase.kind === 'loading'
      ? phase.rows
      : bundle
        ? failedRows(bundle).map((r) => (r.source === retrying ? { ...r, state: 'reading', message: null } : r))
        : [];
  // 06:7.3: the record line is always the template line. Only the voice line comes from the model.
  const lineOf = (f: Finding): string => f.line;
  const voiceOf = (f: Finding): string | null => voiceFor(voices, f);
  const pipeFound = PIPE_CHOICES.find((c) => c.id === pipeAnswer);
  const pipeLine = pipeFound && bundle && pipeTestOffered(bundle) ? ownCheckLine(pipeFound.found) : null;
  const panel: PanelItem | null = vm && panelKey && phase.kind === 'shown' ? panelFor(vm, panelKey, lineOf, phase.sampleNote, voices) : null;

  return (
    <>
      <header className="top">
        <h1 className="brand">What Haunts This House</h1>
        <button type="button" className="btn night-btn" aria-pressed={shown === 'night'} onClick={toggleTheme}>
          {themeLabel(shown)}
        </button>
      </header>
      <main id="main">
        <section className="hero opening" aria-labelledby="opening-n">
          <p className="personal">
            {PERSONAL_LINE}{' '}
            <span className="personal-cite">
              Source:{' '}
              <a href={PERSONAL_LINK} target="_blank" rel="noopener noreferrer">
                {PERSONAL_CITE}
              </a>
              .
            </span>
          </p>
          <div className="number-block">
            <p id="opening-n" className="number">
              <span className="big-number">{EPA_COUNT}</span>{' '}
              <span className="number-line">
                <T term="lead service line">lead service lines</T>
                {EPA_COUNT_LINE.slice('lead service lines'.length)}
              </span>
            </p>
            <p className="cite">
              Source:{' '}
              <a href={EPA_COUNT_LINK} target="_blank" rel="noopener noreferrer">
                {EPA_COUNT_CITE}
              </a>
              .
            </p>
          </div>
          <div className="why">
            <p className="harm">
              {CDC_LINE} Source:{' '}
              <a href={CDC_LINK} target="_blank" rel="noopener noreferrer">
                {CDC_CITE}
              </a>
              . {PAGE_LINE}
            </p>
            <div className="reach">
              <p className="field">
                {FIELD_LINE} Source:{' '}
                <a href={FIELD_LINK} target="_blank" rel="noopener noreferrer">
                  {FIELD_CITE}
                </a>
                .
              </p>
              <p>
                {MOVERS_LINE} Source:{' '}
                <a href={MOVERS_LINK} target="_blank" rel="noopener noreferrer">
                  {MOVERS_CITE}
                </a>
                .
              </p>
              <p>
                {COST_LINE} Source:{' '}
                <a href={COST_LINK} target="_blank" rel="noopener noreferrer">
                  {COST_CITE}
                </a>
                .
              </p>
            </div>
          </div>
          <div className="house-col">
            <EmptyHouse line={HOUSE_LINE} />
            <div className="doorstep">
              <form className="lookup" onSubmit={lookUp} noValidate>
                <label htmlFor="address">US street address</label>
                <div className="row">
                  <input
                    id="address"
                    type="text"
                    inputMode="text"
                    autoComplete="street-address"
                    placeholder="1300 Perdido St, New Orleans, LA 70112"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={200}
                  />
                  <button type="submit" className="btn primary">
                    Look up the records
                  </button>
                </div>
              </form>
              <div className="samples">
                <span className="samples-label">Or open a sample of recorded replies:</span>
                {SAMPLES.map((s) => (
                  <button key={s.id} type="button" className="btn" onClick={() => sample(s)}>
                    {s.button}
                  </button>
                ))}
              </div>
              <p className="reads">
                The page reads the <T term="flood zone" /> at the address point, the hazard ratings for the <T term="census tract" />, the <T term="radon zone" /> for the
                county, and the service line records in New York State, with counts near the address for seven other water systems.
              </p>
              <details className="fine-print">
                <summary>What this page reads and keeps</summary>
                <p className="note ny-only">
                  {NY_ONLY_FIRST_SCREEN} {LCRR_LINE} Source:{' '}
                  <a href={LCRR_LINK} target="_blank" rel="noopener noreferrer">
                    {LCRR_LABEL}
                  </a>
                  .
                </p>
                <p className="note reach-note">
                  {POPULATION_LINE} Source:{' '}
                  <a href={POPULATION_LINK} target="_blank" rel="noopener noreferrer">
                    {POPULATION_LINK_LABEL}
                  </a>
                  .
                </p>
                {mode === 'direct' ? <p className="note">{PRIVACY_NOTE}</p> : null}
                {mode === 'direct' && askAt !== null ? <p className="note">{PRIVACY_NOTE_SERVER}</p> : null}
              </details>
            </div>
          </div>
          <section className="newhere" aria-labelledby="newhere-h">
            <h2 id="newhere-h">New here?</h2>
            <p>{NEW_HERE_LINE}</p>
          </section>
          {/* Design sprint: the New York number sits on the first screen, beside the house, once. */}
          <section className="headline" aria-labelledby="headline-h">
            <h2 id="headline-h">One number from the New York inventory</h2>
            <p>{HEADLINE.line}</p>
            <p className="small">
              Source:{' '}
              <a href={HEADLINE.link} target="_blank" rel="noopener noreferrer">
                New York State Lead Service Line Inventory
              </a>
              , {HEADLINE.asOf}.
            </p>
          </section>
        </section>

        {/* 06:5.5: the one polite live region. Each step is a new line, said once; only the first shows while reading. */}
        <div aria-live="polite" className="live">
          {said.map((s, i) => (
            <p key={i} className={i === 0 && phase.kind === 'loading' ? 'loading' : 'sr-only'}>
              {s}
            </p>
          ))}
          {phase.kind === 'refused' ? <p className="refused">{phase.message}</p> : null}
        </div>

        {rows.length > 0 ? <StatusList rows={rows} reading={phase.kind === 'loading'} retrying={retrying} onRetry={retry} /> : null}

        {vm && shownPlace && (phase.kind === 'shown' || phase.kind === 'loading') ? (
          <section className="results" aria-labelledby="results-h" data-complete={phase.kind === 'shown' ? 'true' : 'false'}>
            {phase.kind === 'shown' ? (
              <h2 id="results-h" tabIndex={-1} ref={resultsRef}>
                Records read for {shownPlace.matchedAddress}
              </h2>
            ) : (
              <h2 id="results-h">Reading the records for {shownPlace.matchedAddress}</h2>
            )}
            {phase.sampleNote ? <p className="note sample-note">{phase.sampleNote}</p> : null}
            <p className="note">
              Ghosts stand for records rated high. Lit rooms were checked and hold no ghost. The marks on the attic door frame count the federal disaster declarations, one mark each, in fives. Each number on the drawing matches a numbered room card. Hazard ratings describe the <T term="census tract" />, from the{' '}
              <T term="National Risk Index" />. The <T term="flood zone" /> is read at the address point.
            </p>
            <House
              vm={vm}
              onOpen={setPanelKey}
              onRetry={retry}
              retrying={retrying}
              basementExtra={bundle && pipeTestOffered(bundle) ? <PipeTest answer={pipeAnswer} onAnswer={setPipeAnswer} /> : null}
            />
            {vm.floodInsurance ? (
              <p className="flood-statement">
                {vm.floodInsurance} <T term="special flood hazard area" />
              </p>
            ) : null}
            {phase.kind === 'shown' && bundle ? (
              <>
            {vm.quietHouse ? <p className="quiet-house">{vm.quietHouse}</p> : null}

            {/* Design sprint: the room cards show each record; the same records as a plain list sit in one closed section, the house's text equivalent. */}
            <details className="record-list">
            <summary>Every ghost and quiet room, as a list</summary>
            <h2>Ghosts</h2>
            {vm.ghosts.length === 0 ? <p>No ghosts on these records.</p> : null}
            <ol className="list">
              {vm.ghosts.map((g, i) => (
                <li key={g.key}>
                  <button type="button" className="link-btn" onClick={() => setPanelKey(g.key)}>
                    {g.name}
                  </button>
                  {voiceOf(g.item) ? (
                    <p className="voice-line">
                      <em aria-describedby={`voice-mark-${i}`}>{voiceOf(g.item)}</em>{' '}
                      <span id={`voice-mark-${i}`} className="model-mark">
                        {MODEL_MARK}
                      </span>
                    </p>
                  ) : null}
                  <p>
                    <TermText text={lineOf(g.item)} terms={termsFor(g.item.kind)} />
                  </p>
                </li>
              ))}
            </ol>

            <h2>Quiet rooms</h2>
            <ol className="list">
              {vm.quiet.map((q) => (
                <li key={q.key}>
                  <button type="button" className="link-btn" onClick={() => setPanelKey(q.key)}>
                    {q.name}
                  </button>
                  <p>
                    <TermText text={q.item.line} terms={termsFor(q.item.kind)} />
                  </p>
                  {q.note ? <FloodNoteText note={q.note} /> : null}
                </li>
              ))}
            </ol>

            {vm.counted.length ? (
              <>
                <h2>Counted in the attic</h2>
                <ol className="list">
                  {vm.counted.map((c) => (
                    <li key={c.key}>
                      <button type="button" className="link-btn" onClick={() => setPanelKey(c.key)}>
                        {c.name}
                      </button>
                      <p>
                        <TermText text={c.item.line} terms={['disaster declaration']} />
                      </p>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
            </details>

            <h2>What was checked</h2>
            <table className="checked">
              <caption className="sr-only">Each public source and what it returned</caption>
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Result</th>
                  <th scope="col">Line</th>
                </tr>
              </thead>
              <tbody>
                {vm.checked.map((c) => (
                  <tr key={c.source}>
                    <th scope="row">{c.label}</th>
                    <td>{c.result}</td>
                    <td>
                      <TermText text={c.line} terms={c.source === 'water' ? ['community water system'] : c.source === 'claims' ? ['NFIP claim'] : []} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {vm.messages.length ? (
              <ul className="messages">
                {vm.messages.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            ) : null}
            <p className="note">{ask === null ? TEMPLATE_NOTE_DIRECT : bundle.findings.some((f) => voiceOf(f) !== null) ? MODEL_NOTE : TEMPLATE_NOTE}</p>
            <Letter bundle={bundle} ownCheck={pipeLine} />
              </>
            ) : null}
          </section>
        ) : null}

      </main>
      <footer className="foot">
        <p>
          Records come from the US Census Bureau, FEMA, EPA and the New York State Department of Health. This page claims nothing about a building beyond its flood zone and, where
          the New York inventory lists it, its service line. Code under the Apache-2.0 licence.{' '}
          <a href="https://github.com/usv240/what-haunts-this-house">Source code</a>.
        </p>
      </footer>
      <SourcePanel panel={panel} onClose={() => setPanelKey(null)} />
    </>
  );
}

/** 06:5.2, 06:8.2: one row per source while reading; after the lookup, a row for each source that did not answer. */
function StatusList({
  rows,
  reading,
  retrying,
  onRetry,
}: {
  rows: StatusRow[];
  reading: boolean;
  retrying: ProgressSource | null;
  onRetry: (source: ProgressSource) => void;
}): React.JSX.Element {
  return (
    <section className="status-list" aria-labelledby="status-h">
      <h2 id="status-h">{reading ? 'The records, as they arrive' : 'Records that did not answer'}</h2>
      <ul className="status-rows">
        {rows.map((r) => (
          <li key={r.source} className={`status-row ${r.state}`} data-source={r.source} data-state={r.state}>
            <span className="row-name">{SOURCE_NAMES[r.source]}</span><span className="row-state">{ROW_WORDS[r.state]}</span>
            {r.message ? <p className="row-reason">{r.message}</p> : null}
            {canRetry(r) ? (
              <>
                <button type="button" className="btn retry" disabled={retrying !== null} onClick={() => onRetry(r.source)}>
                  {retryLabel(r.source)}
                </button>
                {r.source === 'flood' ? (
                  <p className="row-link">
                    Look up the address point yourself on the{' '}
                    <a href={FLOOD_VIEWER_LINK} target="_blank" rel="noopener noreferrer">
                      {FLOOD_VIEWER_LABEL}
                    </a>
                    .
                  </p>
                ) : null}
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}