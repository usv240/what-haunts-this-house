// The first screen's opening block (spec 06 requirement 3, design sections 1 and 3). Every figure was read
// from its source on Dec 3, 2026. Do not change a figure without a new read of the source.

/** EPA: "The 7th DWINSA now estimates a total of four million lead service lines." */
export const EPA_COUNT = '4 million';
export const EPA_COUNT_LINE = 'lead service lines across the US, EPA estimates. A service line is the pipe that brings water from the main in the street into a building.';
export const EPA_COUNT_CITE = 'EPA, 7th Drinking Water Infrastructure Needs Survey and Assessment, page updated May 20, 2026';
export const EPA_COUNT_LINK = 'https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment';

/** CDC's sentence, with "associated with" reworded to "linked to". Page updated Nov 25, 2026. */
export const CDC_LINE = "Even low levels of lead in a child's blood are linked to developmental delays, difficulty learning and behavior problems, CDC says.";
export const CDC_LINK = 'https://www.cdc.gov/lead-prevention/about/index.html';
export const CDC_CITE = 'CDC, page updated Nov 25, 2026';
export const PAGE_LINE = 'This page shows what the public records say about an address before you sign.';

/** Census: "The percentage of movers to a different residence in 2025 was 11.6 percent". */
export const MOVERS_LINE = '11.6 percent of people in the US moved to a different home in 2025.';
export const MOVERS_LINK = 'https://www.census.gov/topics/population/migration/guidance/acs-1yr.html';
export const MOVERS_CITE = 'Census, American Community Survey 2025';

/** EPA, 89 FR 86418, footnote 22: "$1,920 to $5,400, with a central tendency (median) of $3,273". */
export const COST_LINE = 'Replacing the customer-owned part of a lead service line costs $1,920 to $5,400, median $3,273, EPA estimates.';
export const COST_LINK = 'https://www.govinfo.gov/content/pkg/FR-2024-10-30/html/2024-23549.htm';
export const COST_CITE = 'EPA, 89 FR 86418, Oct 30, 2024';

/**
 * Spec 07 requirement 1: the personal statement comes first. The owner has no personal-experience.md, so this is
 * line 3 of the What Haunts This House section of submission/personal-lines.md, word for word. Line 1, the
 * recommended one, quotes EPA's "no known safe level", and honesty rule H4 bans that word on the page.
 * The figure: 2,013,360 lines whose material is not yet identified, counted on Dec 3, 2026 (docs/headline.md).
 */
export const PERSONAL_LINE =
  "New York's water systems have not yet identified the material of over two million service lines. Families buying there deserve to know before signing.";
export const PERSONAL_CITE = 'New York State Lead Service Line Inventory: 2,013,360 lines not yet identified, counted Dec 3, 2026';
export const PERSONAL_LINK = 'https://health.data.ny.gov/d/j63k-4n92';

/** Spec 07 requirement 1: this project's own measured result, from docs/field-study.md (run on Dec 4, 2026). */
export const FIELD_LINE = "In this project's field study of 50 public buildings, the house was drawn for 48, with a median of 2.0 seconds to the house.";
export const FIELD_LINK = 'https://github.com/usv240/what-haunts-this-house/blob/main/docs/field-study.md';
export const FIELD_CITE = 'field study, Dec 4, 2026';
export const HOUSE_LINE = 'Type an address and the records move in.';
