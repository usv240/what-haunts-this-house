// The Pipe Test (spec 06 requirement 9, design section 7). Pure.
// Every quote is EPA's own wording from "Protect Your Tap: A Quick Check for Lead", as saved in
// docs/sources/epa-protect-your-tap-2026-12-03.json (fetched Dec 3, 2026; page last updated November 24, 2026).
// Sentences that use a word honesty rule H4 bans, or a building phrase rule H1 bans, are left out or put plainly.
import type { RecordBundle } from '@what-haunts/records';

export const PIPE_GUIDE_LINK = 'https://www.epa.gov/ground-water-and-drinking-water/protect-your-tap-quick-check-lead-0';
export const PIPE_GUIDE_NAME = 'Protect Your Tap: A Quick Check for Lead';
export const PIPE_TESTING_COST = 'Testing costs between $15.00 and $100.00.';

/** 06:9.1: the basement ghost's template line that invites the check. Never model text. */
export const PIPE_INVITE = 'The basement ghost asks you to look at the pipe yourself. EPA\'s quick check needs a key or a coin and a magnet.';
export const PIPE_OPEN = 'Check the pipe yourself';

export interface PipeStep {
  title: string;
  /** EPA's sentences, word for word. */
  quotes: string[];
  /** A plain line of ours, after the quotes, when EPA's own sentence could not be quoted. */
  plain?: string;
}

export const PIPE_STEPS: readonly PipeStep[] = [
  {
    title: 'Find the water meter',
    quotes: ['The first step is to locate your water meter.', 'Your water meter may be inside: in the basement, crawlspace, or garage.'],
    plain: 'EPA says it may also be outside, on the sidewalk or in the yard, between the main and the building.',
  },
  {
    title: 'Find where the service line comes in',
    quotes: [
      'If your meter was inside, then the line should be near it on the same wall.',
      'If your meter was outside, then the line should enter the home closest to that spot.',
      'You should see a valve on it',
    ],
    plain: 'EPA says the incoming pipe comes in through an outside wall or the floor, and then connects to the water meter.',
  },
  {
    title: 'Scratch the pipe gently with a key or coin',
    quotes: ['Use a key or a coin to gently scratch the pipe you found close to where it comes in through the wall or floor and look at what color it is.'],
  },
  {
    title: 'Hold a magnet to it',
    quotes: [
      'If it is hard to scratch and a magnet sticks to the pipe, you may have galvanized steel pipes.',
      'If it is soft and a magnet does not stick, you may have lead pipes.',
    ],
  },
];

export type PipeChoiceId = 'plastic' | 'copper' | 'galvanized' | 'lead' | 'cannot';
export interface PipeChoice {
  id: PipeChoiceId;
  /** What the visitor picks. */
  label: string;
  /** How the water system request words it, after "found:". */
  found: string;
  /** EPA's result for this choice, word for word. */
  epa: string[];
}

export const PIPE_CHOICES: readonly PipeChoice[] = [
  {
    id: 'plastic',
    label: 'Plastic',
    found: 'a plastic pipe',
    epa: [
      'Your pipe appears plastic.',
      'Plastic is not a source of lead in drinking water.',
      'There still might be lead in other parts of your plumbing.',
      'It might still be good to have your water tested and know how to reduce exposure.',
    ],
  },
  {
    id: 'copper',
    label: 'Orange like a penny, and a magnet does not stick',
    found: 'a pipe that is orange like a penny where scratched, and a magnet does not stick',
    epa: [
      "If you scratch the pipe and underneath the color of the pipe is orange like a penny and a magnet doesn't stick to it, your service line is copper.",
      'Copper is not a source of lead in drinking water.',
      'You still may have lead elsewhere in your plumbing.',
    ],
  },
  {
    id: 'galvanized',
    label: 'Hard to scratch, and a magnet sticks',
    found: 'a pipe that is hard to scratch, and a magnet sticks',
    epa: [
      'Galvanized steel pipes can trap lead on their inside surface and periodically release those bits of lead, even after lead plumbing is removed.',
      'Some galvanized steel pipes have been lined with lead.',
    ],
  },
  {
    id: 'lead',
    label: 'Easy to scratch, and a magnet does not stick',
    found: 'a pipe that is easy to scratch, and a magnet does not stick',
    epa: [
      "If your pipe can be easily scratched and a magnet doesn't stick to it then it may be made of lead.",
      'If you have lead pipes you should take actions to reduce your exposure to lead in water.',
    ],
  },
  {
    id: 'cannot',
    label: 'I cannot tell',
    found: 'I could not tell what the pipe is made of',
    epa: ['Testing your drinking water is the only way to confirm if lead is present.'],
  },
];

/**
 * 06:9.1: the check is offered when the service line record is lead, galvanized requiring replacement or
 * unknown (a service line ghost), when there is no address record for the line (outside New York, no row,
 * or the inventory did not answer), and when a nearby count was read. Not for a row recorded as non-lead or no service.
 */
export function pipeTestOffered(b: RecordBundle): boolean {
  if (b.findings.some((f) => f.kind === 'service-line')) return true;
  if ((b.nearby ?? { kind: 'not-covered' }).kind !== 'not-covered') return true;
  const row = b.checked.find((c) => c.source === 'nylsl');
  return row !== undefined && row.result !== 'answered';
}
