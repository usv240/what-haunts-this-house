// The letter to the seller or landlord and the water system request (spec 03 requirements 1 and 2).
import { FLOOD_INSURANCE_LINE } from './classify.ts';
import { nearbyLetterLine } from './sources/lsl-nearby.ts';
import type { ClaimsFacts, Finding, RecordBundle, WaterSystemFact, WaterSystemUnknownFact } from './types.ts';
import { QUIET_HOUSE_LINE } from './types.ts';

export interface LetterSection {
  heading: string;
  lines: string[];
}
export interface Letter {
  sections: LetterSection[];
}

export const LETTER_GREETING = 'Dear seller or landlord,';
export const LETTER_OPENING =
  'I read the public records for this address before signing. I have some questions, and I would be grateful for written answers.';
export const LETTER_CLOSING = 'Thank you.';

const FLOOD_QUESTIONS = [
  'Has the property had flood or water damage? When, and what was repaired?',
  'Is there a flood insurance policy, and what does it cost each year?',
  'Have flood insurance claims been paid for this property?',
];
const LINE_QUESTIONS = [
  'What is the material of the water service line on both sides, as verified by the water system?',
  'Has the line been replaced, or is a replacement scheduled?',
  'Has the water been tested for lead, and can you share the results?',
];
const RADON_QUESTIONS = ['Has the property been tested for radon? When, with what result, and is there a mitigation system?'];
const WIND_QUESTIONS = ['How old is the roof?', 'Have there been wind or hail insurance claims or repairs?'];
const FIRE_QUESTIONS = ['Has the property had fire damage or a wildfire insurance claim?'];
const OTHER_QUESTIONS = ['Has this hazard damaged the property, and what was repaired?'];

export function questionsFor(f: Finding): string[] {
  if (f.kind === 'flood-zone') return FLOOD_QUESTIONS;
  if (f.kind === 'service-line') return LINE_QUESTIONS;
  if (f.kind === 'radon') return RADON_QUESTIONS;
  if (f.hazard === 'IFLD' || f.hazard === 'CFLD' || f.hazard === 'TSUN') return FLOOD_QUESTIONS;
  if (f.hazard === 'HRCN' || f.hazard === 'SWND' || f.hazard === 'TRND' || f.hazard === 'HAIL') return WIND_QUESTIONS;
  if (f.hazard === 'WFIR') return FIRE_QUESTIONS;
  return OTHER_QUESTIONS;
}

/** Builds the letter. `lineFor` lets spec 03 put checked model text in place of a finding's line. */
export function buildLetter(bundle: RecordBundle, claims: ClaimsFacts, lineFor: (f: Finding) => string = (f) => f.line, opening = LETTER_OPENING): Letter {
  const sections: LetterSection[] = [{ heading: '', lines: [LETTER_GREETING, opening] }];
  const asked = new Set<string>();
  if (bundle.findings.length === 0) {
    sections.push({ heading: 'What the records show', lines: [QUIET_HOUSE_LINE] });
  }
  for (const f of bundle.findings) {
    const qs = questionsFor(f).filter((q) => !asked.has(q));
    qs.forEach((q) => asked.add(q));
    sections.push({ heading: 'From the public record', lines: [lineFor(f), ...qs] });
  }
  if (!FLOOD_QUESTIONS.every((q) => asked.has(q))) {
    sections.push({ heading: 'Past damage, claims and repairs', lines: FLOOD_QUESTIONS.filter((q) => !asked.has(q)) });
  }
  const facts: string[] = [];
  for (const fact of bundle.letterFacts) if (fact.kind === 'disaster-history') facts.push(fact.line);
  // 06:2.6: the nearby count, worded for the area. A bundle from an older server has no nearby field.
  const near = nearbyLetterLine(bundle.nearby ?? { kind: 'not-covered' });
  if (near !== null) facts.push(near);
  if (claims.state === 'answered') facts.push(claims.fact?.line ?? claims.noDataLine ?? '');
  else if (claims.state === 'failed' || claims.state === 'skipped') facts.push(claims.message);
  if (bundle.floodInsuranceStatement) facts.push(FLOOD_INSURANCE_LINE);
  const shown = facts.filter((l) => l !== '');
  if (shown.length > 0) sections.push({ heading: 'Other records for this area', lines: shown });
  const docs = ["The seller's disclosure form.", 'The flood insurance policy and its claims history.'];
  if (bundle.floodInsuranceStatement) docs.push('An elevation certificate.');
  docs.push('Any inspection reports.', 'Receipts for repairs.');
  if (bundle.findings.some((f) => f.kind === 'service-line')) docs.push('Any water test results.');
  sections.push({ heading: 'Documents I would like to see', lines: docs });
  sections.push({ heading: '', lines: [LETTER_CLOSING] });
  return { sections };
}

export interface WaterRequest {
  to: string;
  lines: string[];
}

/** 06:9.4: the visitor's own Pipe Test answer, as one line of the water system request. It is never a record. */
export const OWN_CHECK_LEAD = "My own check, following EPA's Protect Your Tap guide, found:";
export function ownCheckLine(found: string): string {
  return `${OWN_CHECK_LEAD} ${found}. This is my own check, not a record.`;
}

/**
 * The request to the water system, when a service line finding exists (03:2.1, 03:2.3), or when the visitor
 * gave a Pipe Test answer (06:9.4). `ownCheck` is that answer's line, added once and only when given.
 */
export function buildWaterRequest(bundle: RecordBundle, ownCheck: string | null = null): WaterRequest | null {
  const line = bundle.findings.find((f) => f.kind === 'service-line');
  if (!line && ownCheck === null) return null;
  const water = bundle.letterFacts.find((f): f is WaterSystemFact => f.kind === 'water-system');
  const unknown = bundle.letterFacts.find((f): f is WaterSystemUnknownFact => f.kind === 'water-system-unknown');
  let to: string;
  if (water && water.systems.length === 1) to = `To ${water.systems[0]!.name} (${water.systems[0]!.pwsid}), the water system that likely serves this address.`;
  else if (water) to = `To the water systems that likely serve this address: ${water.systems.map((s) => `${s.name} (${s.pwsid})`).join(', ')}.`;
  else if (unknown || line) to = `To the water system for ${unknown?.locality ?? 'this locality'}. The inventory does not name the water system.`;
  else to = 'To the water system that likely serves this address.';
  return {
    to,
    lines: [
      'Hello,',
      line ? line.line : 'I would like to know what the water service line at this address is made of.',
      ...(ownCheck !== null ? [ownCheck] : []),
      'Could you tell me the verified material of the service line on both the public side and the customer side?',
      'Is a replacement scheduled, and when?',
      'Can you test the water at this address, or tell me how to request a test?',
      LETTER_CLOSING,
    ],
  };
}

export function letterText(letter: Letter): string {
  return letter.sections
    .map((s) => [s.heading, ...s.lines].filter((l) => l !== '').join('\n'))
    .join('\n\n');
}

export function requestText(r: WaterRequest): string {
  return [r.to, '', ...r.lines].join('\n');
}
