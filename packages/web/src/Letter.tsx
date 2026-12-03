'use client';
// The letter and the water system request (spec 03 requirements 1 to 3).
import { buildLetter, buildWaterRequest, chooseText, type Finding, letterText, type RecordBundle, requestText } from '@what-haunts/records';
import React, { useState } from 'react';

function CopyButton({ text, label }: { text: string; label: string }): React.JSX.Element {
  const [said, setSaid] = useState('');
  return (
    <span>
      <button
        type="button"
        className="btn"
        onClick={() => {
          const done = (): void => setSaid('Copied.');
          if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => setSaid('The text could not be copied. Select it and copy it by hand.'));
        }}
      >
        {label}
      </button>
      <span role="status" className="status">
        {said}
      </span>
    </span>
  );
}

export function Letter({ bundle, words }: { bundle: RecordBundle; words: Readonly<Record<string, string>> }): React.JSX.Element {
  const lineFor = (f: Finding): string => chooseText(words[f.id], f.line, f.record, f.scope, f.source);
  const letter = buildLetter(bundle, bundle.claims, lineFor);
  const request = buildWaterRequest(bundle);
  const text = letterText(letter);
  return (
    <section id="letter" className="letter" aria-labelledby="letter-h">
      <h2 id="letter-h">Questions to ask before you sign</h2>
      {request ? (
        <div className="paper">
          <h3>To the water system</h3>
          <p>{request.to}</p>
          {request.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          <CopyButton text={requestText(request)} label="Copy the request" />
        </div>
      ) : null}
      <div className="paper">
        <h3>To the seller or landlord</h3>
        {letter.sections.map((s, i) => (
          <div key={i}>
            {s.heading ? <h4>{s.heading}</h4> : null}
            {s.lines.map((l, j) => (
              <p key={j}>{l}</p>
            ))}
          </div>
        ))}
        <div className="no-print actions">
          <CopyButton text={text} label="Copy the letter" />
          <button type="button" className="btn" onClick={() => window.print()}>
            Print the letter
          </button>
        </div>
      </div>
    </section>
  );
}
