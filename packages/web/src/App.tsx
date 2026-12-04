'use client';
// The page (spec 02 requirements 1 to 8, spec 03 requirement 4).
import {
  type Finding,
  loadClaimsForLetter,
  realClock,
  type RecordBundle,
  type RecordsResponse,
} from '@what-haunts/records';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { liveClient, MODE } from './clients.ts';
import { LCRR_LABEL, LCRR_LINE, LCRR_LINK, NY_ONLY_FIRST_SCREEN, POPULATION_LINE, POPULATION_LINK, POPULATION_LINK_LABEL } from './explain.ts';
import { HEADLINE } from './headline.ts';
import { FloodNoteText, House } from './House.tsx';
import { Letter } from './Letter.tsx';
import { runSample, SAMPLES, type Sample } from './samples.ts';
import { type PanelItem, SourcePanel } from './SourcePanel.tsx';
import { T } from './Toggletip.tsx';
import { panelFor, viewModel, withClaims } from './view.ts';
import { fetchWords, markPanel, MODEL_MARK, modelWrote, SERVER_URL, shownLine, wordsUrl } from './words-client.ts';

export type Phase =
  | { kind: 'idle' }
  | { kind: 'loading'; label: string }
  | { kind: 'refused'; message: string }
  | { kind: 'shown'; bundle: RecordBundle; sampleNote: string | null };

export const LEAD_LINE =
  'Imagine you are about to sign for your first home. The listing shows the kitchen and the light. It does not show the flood zone, the hazard ratings for the census tract, the radon zone, or what the water pipe is made of. Public records do.';
export const PRIVACY_NOTE =
  'In this version your browser asks each public source directly. Each source sees what it is asked, such as the address or the point, and your network address. This page keeps nothing: no cookies, no storage, no logs.';
export const PRIVACY_NOTE_SERVER =
  'When our server on AWS answers, the page also sends it the records behind each ghost, without the address, so a model on Amazon Bedrock can reword the ghost lines. The server sees your network address. Its log keeps no address, ZIP code or network address.';
export const TEMPLATE_NOTE_DIRECT = 'The ghost lines are written from templates. The model step runs only on the server version.';
export const TEMPLATE_NOTE = 'The ghost lines are written from templates.';
export const MODEL_NOTE = `Some ghost lines were written by a model on Amazon Bedrock. Those lines are marked "${MODEL_MARK.replace(/\.$/, '')}". Each one passed a check that every number and date in it is in the record.`;

export function App({
  initial = { kind: 'idle' },
  mode = MODE,
  serverUrl = SERVER_URL,
  initialWords = {},
}: {
  initial?: Phase;
  mode?: 'direct' | 'server';
  serverUrl?: string;
  initialWords?: Record<string, string>;
}): React.JSX.Element {
  const [phase, setPhase] = useState<Phase>(initial);
  const [night, setNight] = useState(false);
  const [address, setAddress] = useState('');
  const [panelKey, setPanelKey] = useState<string | null>(null);
  const [words, setWords] = useState<Record<string, string>>(initialWords);
  const [wordsTried, setWordsTried] = useState(Object.keys(initialWords).length > 0);
  const askAt = wordsUrl(mode, serverUrl);
  const run = useRef(0);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('night', night);
  }, [night]);

  const show = useCallback(
    (r: RecordsResponse, sampleNote: string | null, id: number, live: boolean): void => {
      if (id !== run.current) return;
      if (r.state === 'refused') {
        setPhase({ kind: 'refused', message: r.message });
        return;
      }
      setPhase({ kind: 'shown', bundle: r.bundle, sampleNote });
      setWords({});
      setWordsTried(false);
      requestAnimationFrame(() => resultsRef.current?.focus());
      const zip5 = r.bundle.place.zip5;
      if (live && r.bundle.claims.state === 'pending' && zip5) {
        const client = liveClient();
        loadClaimsForLetter((z) => client.claims(z), realClock, zip5).then((claims) => {
          if (id !== run.current) return;
          setPhase((p) => (p.kind === 'shown' ? { ...p, bundle: withClaims(p.bundle, claims) } : p));
        });
      }
      if (live && askAt !== null) {
        fetchWords(askAt, r.bundle.findings).then((w) => {
          if (id !== run.current) return;
          setWords(w);
          setWordsTried(true);
        });
      }
    },
    [askAt],
  );

  const lookUp = (e: React.FormEvent): void => {
    e.preventDefault();
    const id = ++run.current;
    setPhase({ kind: 'loading', label: 'Reading the public records. This takes up to ten seconds.' });
    liveClient()
      .lookup(address)
      .then(
        (r) => show(r, null, id, true),
        () => show({ state: 'refused', message: 'The records could not be read. Please try again.' }, null, id, true),
      );
  };

  const sample = (s: Sample): void => {
    const id = ++run.current;
    setAddress('');
    setPhase({ kind: 'loading', label: 'Opening the sample.' });
    runSample(s).then((r) => show(r, s.note, id, false));
  };

  const bundle = phase.kind === 'shown' ? phase.bundle : null;
  const vm = bundle ? viewModel(bundle) : null;
  const lineOf = (f: Finding): string => shownLine(words, f);
  const byModel = (f: Finding): boolean => modelWrote(words, f);
  const found = vm && panelKey && phase.kind === 'shown' ? panelFor(vm, panelKey, lineOf, phase.sampleNote) : null;
  const panel: PanelItem | null = markPanel(found, bundle?.findings ?? [], words);

  return (
    <>
      <header className="top">
        <p className="brand">What Haunts This House</p>
        <button type="button" className="btn night-btn" aria-pressed={night} onClick={() => setNight((n) => !n)}>
          Night
        </button>
      </header>
      <main id="main">
        <section className="hero" aria-labelledby="title">
          <h1 id="title">What haunts this house?</h1>
          <p className="lead">{LEAD_LINE}</p>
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
          <p className="note ny-only">
            {NY_ONLY_FIRST_SCREEN} {LCRR_LINE} Source:{' '}
            <a href={LCRR_LINK} target="_blank" rel="noopener noreferrer">
              {LCRR_LABEL}
            </a>
            .
          </p>
          <p className="note reach">
            {POPULATION_LINE} Source:{' '}
            <a href={POPULATION_LINK} target="_blank" rel="noopener noreferrer">
              {POPULATION_LINK_LABEL}
            </a>
            .
          </p>
          {mode === 'direct' ? <p className="note">{PRIVACY_NOTE}</p> : null}
          {mode === 'direct' && askAt !== null ? <p className="note">{PRIVACY_NOTE_SERVER}</p> : null}
        </section>

        <section className="newhere" aria-labelledby="newhere-h">
          <h2 id="newhere-h">New here?</h2>
          <ol>
            <li>Type an address, or open a sample.</li>
            <li>Open each ghost to see its record and the public source it came from.</li>
            <li>Read the questions to ask before you sign, and copy or print them.</li>
          </ol>
        </section>

        <div aria-live="polite" className="live">
          {phase.kind === 'loading' ? <p className="loading">{phase.label}</p> : null}
          {phase.kind === 'refused' ? <p className="refused">{phase.message}</p> : null}
        </div>

        {vm && bundle && phase.kind === 'shown' ? (
          <section className="results" aria-labelledby="results-h">
            <h2 id="results-h" tabIndex={-1} ref={resultsRef}>
              Records read for {bundle.place.matchedAddress}
            </h2>
            {phase.sampleNote ? <p className="note sample-note">{phase.sampleNote}</p> : null}
            <p className="note">
              Ghosts stand for records rated high. Lit rooms were checked and are quiet. Each number on the drawing matches a numbered room card. Hazard ratings describe the <T term="census tract" />, from the{' '}
              <T term="National Risk Index" />. The <T term="flood zone" /> is read at the address point.
            </p>
            <House vm={vm} onOpen={setPanelKey} />
            {vm.floodInsurance ? (
              <p className="flood-statement">
                {vm.floodInsurance} <T term="special flood hazard area" />
              </p>
            ) : null}
            {vm.quietHouse ? <p className="quiet-house">{vm.quietHouse}</p> : null}

            <h2>Ghosts</h2>
            {vm.ghosts.length === 0 ? <p>No ghosts on these records.</p> : null}
            <ol className="list">
              {vm.ghosts.map((g) => (
                <li key={g.key}>
                  <button type="button" className="link-btn" onClick={() => setPanelKey(g.key)}>
                    {g.name}
                  </button>
                  <p>{lineOf(g.item)}</p>
                  {byModel(g.item) ? <p className="small model-mark">{MODEL_MARK}</p> : null}
                  <p className="raised">{g.raisedBy}</p>
                  {g.item.kind === 'service-line' ? (
                    <p className="small">
                      <T term="service line" /> <T term="galvanized requiring replacement" />
                    </p>
                  ) : null}
                  {g.item.kind === 'radon' ? (
                    <p className="small">
                      <T term="radon zone" />
                    </p>
                  ) : null}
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
                  <p>{q.item.line}</p>
                  {q.note ? <FloodNoteText note={q.note} /> : null}
                  {q.item.kind === 'disaster-history' ? (
                    <p className="small">
                      <T term="disaster declaration" />
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>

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
                    <td>{c.line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small">
              Terms: <T term="community water system" /> <T term="NFIP claim" />
            </p>
            {vm.messages.length ? (
              <ul className="messages">
                {vm.messages.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            ) : null}
            <p className="note">{askAt === null ? TEMPLATE_NOTE_DIRECT : bundle.findings.some(byModel) ? MODEL_NOTE : wordsTried || phase.sampleNote ? TEMPLATE_NOTE : ''}</p>
            <Letter bundle={bundle} words={words} />
          </section>
        ) : null}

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
