'use client';
// The Pipe Test (spec 06 requirement 9): a short stepper in EPA's own steps, in the basement card.
// The answer lives in React state only, held by the page. It is never stored and never sent (06:9.3).
import React, { useEffect, useId, useRef, useState } from 'react';
import { PIPE_CHOICES, PIPE_GUIDE_LINK, PIPE_GUIDE_NAME, PIPE_INVITE, PIPE_OPEN, PIPE_STEPS, PIPE_TESTING_COST, type PipeChoiceId } from './pipe-test.ts';

export function PipeTest({ answer, onAnswer }: { answer: PipeChoiceId | null; onAnswer: (a: PipeChoiceId | null) => void }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  /** Set when a step changes or the guide opens, so focus moves to the new step's heading, and only then. */
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) {
      moved.current = false;
      heading.current?.focus();
    }
  }, [open, step]);
  const go = (n: number): void => {
    moved.current = true;
    setStep(n);
  };
  const last = PIPE_STEPS.length;
  const choice = PIPE_CHOICES.find((c) => c.id === answer) ?? null;
  return (
    <div className="pipe-test">
      <p className="pipe-invite">{PIPE_INVITE}</p>
      <button
        ref={opener}
        type="button"
        className="btn pipe-test-open"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          moved.current = !open;
          setOpen((o) => !o);
        }}
      >
        {PIPE_OPEN}
      </button>
      <div id={id} className="pipe-guide" hidden={!open}>
        {open ? (
          <>
            {step < last ? (
              <section aria-labelledby={`${id}-h`}>
                <h4 id={`${id}-h`} className="pipe-step-h" tabIndex={-1} ref={heading}>
                  Step {step + 1} of {last + 1}: {PIPE_STEPS[step]!.title}
                </h4>
                {PIPE_STEPS[step]!.quotes.map((q, i) => (
                  <p key={i} className="pipe-quote">
                    EPA says: &quot;{q}&quot;
                  </p>
                ))}
                {PIPE_STEPS[step]!.plain ? <p>{PIPE_STEPS[step]!.plain}</p> : null}
              </section>
            ) : (
              <section aria-labelledby={`${id}-h`}>
                <h4 id={`${id}-h`} className="pipe-step-h" tabIndex={-1} ref={heading}>
                  Step {last + 1} of {last + 1}: What you found
                </h4>
                <fieldset className="pipe-choices">
                  <legend>What did you find?</legend>
                  {PIPE_CHOICES.map((c) => (
                    <label key={c.id} className={answer === c.id ? 'pipe-choice picked' : 'pipe-choice'}>
                      <input type="radio" name="pipe-found" value={c.id} checked={answer === c.id} onChange={() => onAnswer(c.id)} />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </fieldset>
                {choice ? (
                  <div className="pipe-result" role="status">
                    {choice.epa.map((q, i) => (
                      <p key={i} className="pipe-quote">
                        EPA says: &quot;{q}&quot;
                      </p>
                    ))}
                    <p>
                      EPA says: &quot;{PIPE_TESTING_COST}&quot; Source:{' '}
                      <a href={PIPE_GUIDE_LINK} target="_blank" rel="noopener noreferrer">
                        {PIPE_GUIDE_NAME}
                      </a>
                      .
                    </p>
                    <p>Your answer is added to the request to the water system below, as your own check, not a record. It stays on this page and is never sent.</p>
                    <button type="button" className="btn" onClick={() => onAnswer(null)}>
                      Clear my answer
                    </button>
                  </div>
                ) : null}
              </section>
            )}
            <div className="pipe-nav">
              {step > 0 ? (
                <button type="button" className="btn" onClick={() => go(step - 1)}>
                  Back
                </button>
              ) : null}
              {step < last ? (
                <button type="button" className="btn primary" onClick={() => go(step + 1)}>
                  Next step
                </button>
              ) : null}
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setOpen(false);
                  opener.current?.focus();
                }}
              >
                Close the guide
              </button>
            </div>
            <p className="small">
              The steps are EPA&apos;s, from{' '}
              <a href={PIPE_GUIDE_LINK} target="_blank" rel="noopener noreferrer">
                {PIPE_GUIDE_NAME}
              </a>
              .
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
