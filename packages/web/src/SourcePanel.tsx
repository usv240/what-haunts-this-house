'use client';
// The source panel (spec 02 requirement 4): a native dialog with the record and the link.
import type { Finding, LetterFact, QuietRoom } from '@what-haunts/records';
import React, { useEffect, useRef } from 'react';
import { MODEL_MARK } from './words-client.ts';

export interface PanelItem {
  title: string;
  item: Finding | QuietRoom | LetterFact;
  line: string;
  /** Plain lines that explain the item: which record raised it, why it is quiet, how its rating is chosen. */
  notes: string[];
  sampleNote: string | null;
  /** 06:7.1: the ghost's voice line, checked, or null. Never in place of the record line. */
  voice?: string | null;
}

export function SourcePanel({ panel, onClose }: { panel: PanelItem | null; onClose: () => void }): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (panel && !d.open) {
      opener.current = document.activeElement;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    }
    if (!panel && d.open) d.close();
  }, [panel]);
  const close = (): void => {
    onClose();
    const o = opener.current;
    if (o instanceof HTMLElement) o.focus();
  };
  const entries = panel ? Object.entries(panel.item.record) : [];
  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" onClose={close} onCancel={close}>
      {panel ? (
        <div>
          <h2 id="panel-title">{panel.title}</h2>
          {panel.voice ? (
            <p className="voice-line">
              <em aria-describedby="panel-voice-mark">{panel.voice}</em> <span id="panel-voice-mark" className="model-mark">{MODEL_MARK}</span>
            </p>
          ) : null}
          <p className="panel-line">{panel.line}</p>
          {panel.notes.map((n, i) => (
            <p key={i} className="panel-note">
              {n}
            </p>
          ))}
          <h3>The record</h3>
          <table className="record">
            <caption className="sr-only">Fields of the record, as the source sent them</caption>
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v === null || v === '' ? 'not recorded' : String(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {panel.item.version ? <p>Version: {panel.item.version}</p> : null}
          <p>{panel.sampleNote ?? `Read on ${panel.item.fetchedAt.slice(0, 16).replace('T', ' at ')} UTC.`}</p>
          <p>
            <a href={panel.item.link} target="_blank" rel="noopener noreferrer">
              Open the public record
            </a>
          </p>
          <button type="button" className="btn" onClick={close}>
            Close
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
