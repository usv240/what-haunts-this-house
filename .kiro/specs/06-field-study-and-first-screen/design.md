# Design Document

Spec 06: The field study, the first screen and the judge 2 fixes.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First design, from requirements.md rev 0.1. Approved in advance by the user on Dec 3, 2026, on the conditions in requirements.md. |

## 1. What the research changed

- EPA now estimates 4 million lead service lines, not 9.2 million. EPA's 7th DWINSA page: "The 7th DWINSA now estimates a total of four million lead service lines." (https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment, last updated May 20, 2026, read Dec 3, 2026). That is the first-screen number.
- The Lead and Copper Rule Revisions required every system to build an inventory by October 16, 2024, and "The inventory must be made publicly accessible and available online for systems serving >50,000 persons." (89 FR 86418, Oct 30, 2024, Exhibit 1, https://www.govinfo.gov/content/pkg/FR-2024-10-30/html/2024-23549.htm). So large systems publish, and several publish a public map layer that answers count queries without a key (`docs/research/lsl-sources.md`).
- CDC: "Even low levels of lead in blood are associated with developmental delays, difficulty learning, and behavioral issues." (https://www.cdc.gov/lead-prevention/about/index.html, updated Nov 25, 2026). The sentence before it uses a word honesty rule H4 bans, so the page does not quote it.
- Census: "The percentage of movers to a different residence in 2025 was 11.6 percent" (https://www.census.gov/topics/population/migration/guidance/acs-1yr.html, ACS 1-year 2025).
- EPA: "The EPA estimates the cost of removing the customer-owned portion of a service line to range from $1,920 to $5,400, with a central tendency (median) of $3,273." (89 FR 86418, footnote 22, same govinfo URL).
- EPA's Protect Your Tap guide: "All you need is a penny (or key) and a magnet." and "Testing costs between $15.00 and $100.00." Its steps are saved as `docs/sources/epa-protect-your-tap-2026-12-03.json`.
- Seance, a Kiroween 2025 Costume Contest winner, made its motion the app's feedback, not decoration (`docs/research/judge-2.md` section a). The staged reveal follows that lesson.

## 2. Covered systems for nearby counts

From `docs/research/lsl-sources.md`, systems with a public layer, CORS for the static site, a statistics query with distance, and a known publisher. Newark is left out (publisher unconfirmed), and so are Boston (a subset) and Chicago, Cleveland and Milwaukee (no keyless layer).

| PWSID | System | Layer | Class field or fields | Population served (EPA boundaries) |
|---|---|---|---|---|
| PA1510001 | Philadelphia Water Department | `services2.arcgis.com/POWz8dBwmjnei8fu/.../PWD_PFI/FeatureServer/0` | `SLClass` | 1,600,000 |
| TX0150018 | San Antonio Water System | `utility.arcgis.com/usrsvcs/servers/ab122966.../ServiceLineInventory/FeatureServer/0` | `sys_mat` (system side), `cus_mat` (customer side) | 1,999,472 |
| TX0570004 | Dallas Water Utilities | `services2.arcgis.com/rwnOSbfKSwyTBcwN/.../ServiceLine_viewing_.../FeatureServer/0` | `bothsidesstatus` | 1,356,479 |
| CO0116001 | Denver Water | `services.arcgis.com/czCXlxn6hYtK4vdg/.../LRP_Inventory_LCRR_DEMO/FeatureServer/0` | `lsli_final_lead_cat` | 1,287,000 |
| MI0001800 | Detroit Water and Sewerage Department | `utility.arcgis.com/usrsvcs/servers/785ae3fe.../Service_Lines_Public/FeatureServer/0` | `FEDERALCLASSIFICATION` | 633,218 |
| DC0000002 | DC Water | `geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1` | `Display_Category` | 632,323 |
| PA5020038 | Pittsburgh Water | `services5.arcgis.com/jAsbh6V9IpseXByp/.../PGH2O_Water_Service_Line_Material/FeatureServer/0` | `FinalReportedMaterialPublic`, `FinalReportedMaterialPrivate` | 520,000 |

Full URLs are in verified.md Part 7. The seven serve 8,028,492 people by these counts. New York's population is summed from the same layer with `where=PWSID LIKE 'NY%'` and `outStatistics` sum of `Population_Served_Count`, at build time of the headline, and written down with the date. Every figure on the page comes from a recorded reply.

The page shows each class with the source's own label (Unicode format characters removed, per copy.md), so no mapping from a system's classes to federal ones is invented. Two-sided systems show two short lists, "System side" and "Customer side". The class labels are record values: the H1 and H4 scans apply to the page's own wording, and a class label holding a banned word is shown inside quotation marks as the source's label.

The adapter, `packages/records/src/sources/lsl-nearby.ts`:

- input: the point and the PWSIDs from source 6;
- one GET per class field: `<layer>/query?where=1%3D1&geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&distance=250&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outStatistics=[count of the OID field]&groupByFieldsForStatistics=<field>&returnGeometry=false&f=json`;
- it runs after the water system answers, inside the 9 second total budget, with the 5 second source timeout;
- result kinds: `answered` (classes and total), `few` (total under 10), `not-covered` (no PWSID in the list), `failed`, `timed-out`.

Honesty rule H10, added to `.kiro/steering/honesty.md`: text built from a nearby count says "within 250 meters of this address", never "this street", never names a home, and never says the address's own line is lead or not.

## 3. The first screen

Order, top to bottom at 390 px; at 1440 px the number and the form sit left and the house right:

1. `4 million` at display size, then "lead service lines across the US, EPA estimates. A service line is the pipe that brings water from the main in the street into a building." and the citation line "EPA, 7th Drinking Water Infrastructure Needs Survey and Assessment, page updated May 20, 2026".
2. One sentence: "Even low levels of lead in a child's blood are linked to developmental delays, difficulty learning and behavior problems, CDC says. This page shows what the public records say about an address before you sign." The CDC sentence is reworded only to drop "associated with" for "linked to"; it carries its citation.
3. Reach: "11.6 percent of people in the US moved to a different home in 2025 (Census, ACS 2025). Replacing the customer-owned part of a lead line costs $1,920 to $5,400, median $3,273 (EPA, 2024)."
4. Personal line: "Before you sign, you should know what the water pipe is made of." Then the form, on the house's front door at 1440 px, under the number at 390 px.
5. The empty house: unlit windows, no ghosts, the line "Type an address and the records move in." The "New here?" steps beside it. One closed `<details>` "What this page reads and keeps" holds the New York only note, the reach of the lead record (requirement 2.8) and the privacy notes.

The headline at the foot (the New York count) stays, as the second number.

## 4. Progress and the staged reveal

`createRecordsService` gains an optional `onProgress(event)` in the lookup options. Events: `{ source, state: 'asking' | 'answered' | 'failed' | 'timed-out' | 'skipped', message? }`. The bundle is unchanged. The page keeps a `sources` map, renders the status list from it, and builds the view model from a partial bundle: a room lights when its source answers. Ghost entrances use a CSS class added once with `--i` for the stagger: `opacity 0 to 1`, `translateY(12px)` to 0, 240 ms `cubic-bezier(0.23, 1, 0.32, 1)`, delay `calc(var(--i) * 60ms)`. Under reduced motion the class does nothing. The live region gets one sentence per event, never repeated.

A retry button on a failed row re-asks that one source through a new `retrySource(source, place)` on the service, and merges the result.

## 5. The flood map retry

The NFHL adapter retries once after 600 ms on a network error, a timeout or an ArcGIS error body, if the 9 second budget leaves at least 2 seconds. The failure message becomes "The FEMA flood map did not answer, twice. The other records are below." with a link to https://msc.fema.gov/portal/search and a retry button. The spec 01 rule "do not retry more than once" holds.

## 6. Voice lines

The words route gains a `voice` field per item. The prompt asks for one first-person sentence in the ghost's voice, under 90 characters, with no numbers. `packages/records/src/voice-check.ts` checks each line (requirement 7.2), on the server and again in the page. The ghost list shows: the ghost's name, the voice line in italic with the mark "Written by a model" right after it in the same paragraph, then the record line. The source panel shows the same pair. The old model rewording of record lines is removed, so record lines are always the templates, and the letter never holds model text. While the call runs, the live region says "The ghosts are finding their voices." once.

## 7. The Pipe Test (the inventive feature)

No tool found in the research ties a public record to the visitor's own two-minute check and then to the letter (`docs/research/judge-2.md` section c). The basement offers "Check the pipe yourself" when the line is lead, unknown, not covered or a nearby count. It is a small stepper with EPA's steps: find the meter, find where the line comes in, scratch it with a key or coin, hold a magnet to it. The visitor picks what they found; the page quotes EPA's result for that choice and links the guide. With an answer, the water system request gains "My own check, following EPA's Protect Your Tap guide, found: <choice>." The answer lives in React state only.

Why it raises named criteria:

- Potential Impact: most of the 4 million lead lines are in places no inventory layer covers yet. Every visitor, in any state, leaves with an action and a sentence for the water system.
- Innovation: it turns the haunted basement into a seance with the pipe: the ghost asks a question, the visitor answers from their own house, and the answer goes into the letter. No competitor reviewed does this.
- Design: it gives the basement ghost a job, which is the Costume Contest brief: spooky elements that serve the function.

## 8. Labels, palette and polish

- Attic: "Disaster declarations: 39" with the first and last years, and the marks drawn as tally groups of five on the door frame, at least 6 px wide each at 1440 px.
- Palette tokens: dusk `#26304a`, slate `#4a5568`, lamplight `#e8a33d`, wet earth `#5b4636`, moss `#5f7a4f`, paper `#f3efe6` for light ground with text `#1d2230`. The accent is lamplight on dark and earth on light, checked at 4.5:1 for text.
- Type scale 1.25 from 16 px: 16, 20, 25, 31, 39, display 61 to 96 px for the number with `clamp`.
- Buttons: `transition: transform 160ms cubic-bezier(0.23,1,0.32,1), background-color 160ms ease-out`; `:active { transform: scale(0.97) }`; `:focus-visible` outline with no transition.
- Theme: first visit light; the button reads "Night" or "Day" for the next theme, with `aria-pressed`; stored as `whth-theme` in `localStorage`, holding only "night" or "light". `.kiro/steering/design.md` is updated to say the choice is remembered.

## 9. The field study

`scripts/field-study.ts`:

1. Sample source: the OpenStreetMap Overpass API (keyless, https://overpass-api.de/api/interpreter), one query per area for `amenity=townhall`, `amenity=courthouse` and `amenity=library` with `addr:housenumber`, `addr:street` and a city or postcode tag. Areas: New York State (15 buildings) and the seven cities of section 2 (5 each), 50 in all. Usage policy checked and cited in the result.
2. Selection: sort by OSM element id, take evenly spaced elements, seed written in the result.
3. Raw replies go to `.cache/field-study/`, deleted at the end.
4. Each lookup runs `createRecordsService` with a Node HTTP client wrapped in a per-host throttle (one request per second per host), one lookup at a time, with the progress callback recording each source's result kind and time. The throttle can delay a call, which can only make the app look slower.
5. Rooms: the share of the six rooms that showed at least one record, from the same view model the page uses.
6. Output: `docs/field-study.md`, built by a pure formatter from aggregate counts only.

## 10. Correctness properties

- P06.1: for any set of sampled buildings and results, the field study's output contains no building name, house number with street, ZIP code, coordinate pair or URL from the input.
- P06.2: for any nearby counts, the text contains "within 250 meters of this address", none of the H1 phrases and not "this street"; a total under 10 shows no class count.
- P06.3: for any order in which sources answer or fail, each source gets exactly one final event, and the final view equals the view of the full bundle.
- P06.4: for any string, the voice check accepts it only if it has no digit, no H4 word, no H1 phrase, no other ghost's hazard name, and at most 90 characters.
- P06.5: for any pattern of flood map failures and delays, the adapter calls the flood map at most twice and ends inside the budget.
- P06.6: for any disaster declarations record, the number of marks drawn equals the number of distinct declarations.
- P06.7: for any Pipe Test answer, no HTTP call made by the page carries it, and the water system request holds the answer line if and only if an answer was given.
- P06.8: the theme store writes only "night" or "light", under one key.

## 11. Tests and checks

Each property has a fast-check test named by its id. Example tests cite `06:<req>.<n>`. Fixtures for the nearby counts hold only statistics replies (classes and counts), which carry no address. The visual check covers the first screen, the loading state, a failed source row, the Pipe Test open and the final house, at 390, 768 and 1440 px, light and night, with axe at zero.
