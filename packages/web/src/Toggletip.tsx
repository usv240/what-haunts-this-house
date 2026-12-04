'use client';
// The "i" toggletip (spec 02 requirement 6), drawn as an SVG info icon in the page's 2 px stroke (design sprint).
import React, { useEffect, useId, useRef, useState } from 'react';
import { type Term, termPieces, TERMS } from './terms.ts';

export function Toggletip({ term }: { term: Term }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onFocus = (e: FocusEvent): void => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);
  return (
    <span className="tip" ref={wrap}>
      <button type="button" className="tip-btn" aria-label={`About ${term}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <svg className="tip-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="10" cy="10" r="8.2" />
          <path d="M10 9 V14.5" />
          <circle className="tip-dot" cx="10" cy="5.9" r="1.2" />
        </svg>
      </button>
      <span id={id} role="status" className={open ? 'tip-text open' : 'tip-text'}>
        {open ? TERMS[term] : ''}
      </span>
    </span>
  );
}

/** A term followed by its toggletip. */
export function T({ term, children }: { term: Term; children?: React.ReactNode }): React.JSX.Element {
  return (
    <span className="term">
      {children ?? term}
      <Toggletip term={term} />
    </span>
  );
}

/** 06:6.3: a line with an "i" on each listed term's own word, and no space before the punctuation after it. */
export function TermText({ text, terms }: { text: string; terms: readonly Term[] }): React.JSX.Element {
  return (
    <>
      {termPieces(text, terms).map((p, i) =>
        p.term ? (
          <T key={i} term={p.term}>
            {p.text}
          </T>
        ) : (
          <React.Fragment key={i}>{p.text}</React.Fragment>
        ),
      )}
    </>
  );
}
