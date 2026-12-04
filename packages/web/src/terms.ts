// Plain definitions for the "i" toggletips (spec 02 requirement 6). Each says what the source itself says.
export type Term =
  | 'flood zone'
  | 'special flood hazard area'
  | 'census tract'
  | 'National Risk Index'
  | 'disaster declaration'
  | 'service line'
  | 'lead service line'
  | 'galvanized requiring replacement'
  | 'radon zone'
  | 'community water system'
  | 'NFIP claim';

export const TERMS: Readonly<Record<Term, string>> = {
  'flood zone':
    'FEMA labels land on its flood maps by flood zone. Zones that start with A or V are high-risk areas. Zones B, C and X are moderate- to low-risk areas.',
  'special flood hazard area':
    'Land that FEMA maps as having a 1 percent or greater chance of flooding in any given year. Zones that start with A or V are in it.',
  'census tract':
    'A small area the Census Bureau draws for statistics, usually home to about 1,200 to 8,000 people. The risk index rates the whole tract, not one building.',
  'National Risk Index':
    "FEMA's ratings of 18 natural hazards for each US county and census tract, from Very Low to Very High, compared with the rest of the country.",
  'disaster declaration':
    'A federal declaration of a major disaster, an emergency, or a fire management grant for an area. FEMA lists each county or area it covers.',
  'service line':
    'The pipe that carries water from the water main in the street into a building. The public side is the part the water system owns. The customer side is the part the property owner owns.',
  'lead service line':
    "A service line made of lead, on the water system's side, the property owner's side or both. EPA rules require water systems to list the material of every service line and to replace lead lines.",
  'galvanized requiring replacement':
    'A galvanized steel service line that is or was downstream of a lead line, or of a line whose material is unknown. EPA rules count it for replacement, like a lead line.',
  'radon zone':
    "EPA's 1993 map gives each county a zone from 1 to 3 for predicted indoor radon. Zone 1 has the highest predicted levels. EPA advises testing every home, in every zone.",
  'community water system':
    "A public water system that serves the same people all year. EPA's service area map estimates where each one delivers water.",
  'NFIP claim':
    'A claim under the National Flood Insurance Program. FEMA publishes the claims with names and addresses removed. This page counts them by ZIP code and year of loss.',
};

/** 06:6.3: the words in a line that each term defines, so its "i" sits on the word itself. */
export const TERM_WORDS: Readonly<Record<Term, RegExp>> = {
  'flood zone': /flood zone/i,
  'special flood hazard area': /special flood hazard area/i,
  'census tract': /census tract/i,
  'National Risk Index': /National Risk Index/i,
  'disaster declaration': /disaster declarations?/i,
  'service line': /service lines?/i,
  'lead service line': /lead service lines?/i,
  'galvanized requiring replacement': /galvanized requiring replacement/i,
  'radon zone': /radon (?:zone|map)/i,
  'community water system': /water systems?/i,
  'NFIP claim': /flood insurance claims?/i,
};

export interface TermPiece {
  text: string;
  term: Term | null;
}

/** Splits a line into plain text and the first place each listed term's word appears. Pure. */
export function termPieces(text: string, terms: readonly Term[]): TermPiece[] {
  const hits: Array<{ at: number; end: number; term: Term }> = [];
  for (const term of terms) {
    const m = TERM_WORDS[term].exec(text);
    if (!m) continue;
    const at = m.index;
    const end = at + m[0].length;
    if (hits.some((h) => at < h.end && h.at < end)) continue;
    hits.push({ at, end, term });
  }
  hits.sort((a, b) => a.at - b.at);
  const out: TermPiece[] = [];
  let i = 0;
  for (const h of hits) {
    if (h.at > i) out.push({ text: text.slice(i, h.at), term: null });
    out.push({ text: text.slice(h.at, h.end), term: h.term });
    i = h.end;
  }
  if (i < text.length) out.push({ text: text.slice(i), term: null });
  return out;
}
