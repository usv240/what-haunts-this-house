# Requirements Document

Spec 06: The field study, the first screen and the judge 2 fixes.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft. Approved in advance by the user on Dec 3, 2026, on these conditions: no home address, ZIP code with a date, Locid or census tract of a home anywhere; the only test address is 1300 Perdido St, New Orleans, LA 70112; record figures stay exactly what the sources say; axe stays at zero violations; light stays the default theme for a first visit, with the night theme one press away and remembered. |

## Introduction

A second judge scored the entry 3.0 of 5 (`C:/Hackathons/Kiroween 2026/submission/judge-house-r2.md`, outside the repository). Every judge said the same thing: what a judge sees runs on recorded samples, so Impact and Innovation have no proof. This spec does four things, in this order:

1. A field study: the app's own lookup run on real public buildings, published as counts and rates only. The lead service line record reaches more water systems, still count-only.
2. A first screen that opens with one strong, cited number and the empty house.
3. The fixes the judge listed.
4. Design polish.

The research behind it is in `docs/research/judge-2.md` (winners, harm facts, tools in this space) and `docs/research/lsl-sources.md` (lead service line inventories that answer without a key). The cloud session's review is in `docs/agent-runs/cloud-judge-what-haunts-this-house-2026-12-03.md`.

Words used below:

- A **public building** is a city hall, a town hall, a county courthouse or a public library. Never a home.
- A **nearby count** is the number of service lines in a water system's published inventory within 250 meters of the address point, by the class the system publishes. It never names or returns one line.
- A **covered system** is a water system whose inventory the page can read: New York State's inventory (address level, spec 01) or one of the systems in requirement 2 (nearby counts).
- A **voice line** is one short sentence a ghost says in its own voice, written by the model.

## Requirements

### Requirement 1: The field study

**User Story:** as a judge, I want to see the app work on real places at scale, so that I can trust it beyond the samples.

#### Acceptance Criteria

1. THE field study SHALL be a script, `scripts/field-study.ts`, that picks up to 50 public buildings in the areas of the covered systems from a keyless public source at run time, runs the app's own records service on each, and writes counts and rates only.
2. THE script SHALL keep raw downloads in a gitignored folder (`.cache/field-study/`) and SHALL delete it when it ends, unless `--keep` is given.
3. THE script SHALL never write, log or print a building's name, address, coordinates, tract id, URL of a sampled page or any person's name. Its output SHALL hold only counts, rates, durations, source names, area names (state or city), the run date and the method.
4. THE script SHALL send at most one request per second to any one host, SHALL follow the sample source's usage policy, and SHALL send a descriptive User-Agent.
5. THE published result, `docs/field-study.md`, SHALL give: the run date; the sample source and the selection rule; the sample size by area; for each record source the number answered, failed, timed out and skipped; the median and 90th percentile time to the house; the share of rooms that showed at least one record; and the number of lookups the geocoder could not match. Every rate SHALL be shown with its "cannot tell" share beside it.
6. THE published result SHALL state its limits plainly and SHALL give the exact rerun command.
7. IF the result is weak or surprising, THEN it SHALL be published as it is.

### Requirement 2: Lead service line counts near the address, outside New York

**User Story:** as a buyer outside New York, I want to know what the water system's own inventory lists near the address, so that I know what to ask about the line.

#### Acceptance Criteria

1. THE records service SHALL read nearby counts for an address whose likely water system (source 6) has a PWSID in the covered list of design section 2, from that system's published layer, with one count-only statistics query at the point with a 250 meter distance.
2. THE query SHALL ask for counts only: `outStatistics` with `groupByFieldsForStatistics`, `returnGeometry=false`, and never `outFields` for a row.
3. THE page SHALL show each class as the system publishes it, with its count, and the total, worded "within 250 meters of this address" (honesty rule H10).
4. WHEN the total within 250 meters is under 10, THE page SHALL show "Fewer than 10 service lines are listed within 250 meters of this address." and no class counts.
5. THE page SHALL link to the system's own service line lookup page, so the visitor can find the line for the address there.
6. A nearby count SHALL be a record in the basement card and a letter fact, never a ghost, and SHALL never be presented as the address's own line.
7. WHEN the source fails or times out, THE page SHALL name it in a plain message, and the other records SHALL still show.
8. THE page SHALL show how many people the covered systems serve, from EPA's water system boundaries `Population_Served_Count`, with the read date.
9. EACH new layer SHALL be recorded in `docs/sources/verified.md` with the call and the result before code uses it.

### Requirement 3: One strong number first

**User Story:** as a first-time visitor, I want to know in five seconds why this page exists and what I can do here.

#### Acceptance Criteria

1. THE first screen SHALL open with EPA's estimate of lead service lines, "4 million", at display size, with a visible citation (EPA, 7th Drinking Water Infrastructure Needs Survey and Assessment, page updated May 20, 2026) linked to the EPA page.
2. UNDER it, ONE plain sentence SHALL say who it hurts and what this page lets them do, using CDC's wording on low blood lead levels in children, cited.
3. JUST BELOW, THE page SHALL show the reach at scale: the share of people in the US who moved to a different home in 2025 (Census ACS, 11.6 percent), and EPA's estimate of the cost of replacing the customer-owned part of a service line ($1,920 to $5,400, median $3,273), each cited.
4. THEN the personal line and the main action, the address form.
5. THE README's first lines and the demo script's first 15 seconds SHALL use the same opening.

### Requirement 4: The house is the first screen

**User Story:** as a judge, I want the costume on the first screen.

#### Acceptance Criteria

1. BEFORE any lookup, THE page SHALL draw the empty, unlit house large on the first screen, with the address form on the front door.
2. BESIDE the house at 1440 px, and under the form at 390 px, THE "New here?" three steps SHALL show.
3. THE fine print (New York only note, privacy notes) SHALL sit in one closed `<details>` section under the form.
4. AT 1440 by 900 and at 390 by 844, THE first screenshot SHALL show the number, the house and the address field without scrolling.
5. THE first screen SHALL have an "i" button for each term a newcomer needs: lead service line, census tract, flood zone, radon zone.
6. THE first visit SHALL be light. THE "Night" button SHALL switch to the night theme in one press, show its state in its label, and be remembered in `localStorage` under one key holding only "night" or "light".

### Requirement 5: The house wakes up as the records arrive

**User Story:** as a visitor, I want to see the records arrive, so that the wait is the show and I know what is still coming.

#### Acceptance Criteria

1. THE records service SHALL report each source as it is asked and as it answers, through an optional progress callback, without changing the final bundle.
2. DURING a lookup, THE page SHALL show one status row per source: waiting, reading, answered, or failed with a plain reason and a retry button.
3. EACH room SHALL light as its source answers, and ghosts SHALL enter one by one: opacity and a 12 px rise, at most 280 ms each, with an ease-out curve and a 60 ms stagger.
4. WITH `prefers-reduced-motion: reduce`, THE page SHALL show each state with no movement.
5. EACH step SHALL be announced once through a polite live region: the lookup start, each source answered or failed, and the house complete.
6. THE final page after all sources answer SHALL equal the page built from the full bundle.

### Requirement 6: Labels that tell the truth

1. THE disaster declarations SHALL never be called "quiet". The attic card SHALL show the count of distinct declarations, and the drawing SHALL show one mark per declaration, large enough to count at 1440 px, grouped by fives.
2. EACH ghost in the list SHALL state its rating once. THE "Raised by" sentence SHALL appear only in the source panel.
3. THE "Terms:" row and the orphan "disaster declaration i" line SHALL go; each "i" SHALL sit on the word it defines, with no space before the punctuation after it.

### Requirement 7: The model does visible work

1. EACH ghost SHALL be able to say one voice line, written by the model, in its own voice, set beside the record line and marked right next to it "Written by a model" (`aria-describedby`).
2. A voice line SHALL hold no digit, no H4 word, no H1 phrase, no hazard name other than its ghost's own, and at most 90 characters; the page SHALL check it again and drop any line that fails.
3. THE record line SHALL stay the template line and SHALL never change under the reader.
4. THE letter SHALL hold no model text, on screen, copied or printed.
5. IF the words function fails, is slow or refuses, THEN the ghosts SHALL stay silent and nothing else SHALL change.
6. THE page SHALL announce "The ghosts are finding their voices." while the words function runs, once.

### Requirement 8: The flood map recovers

1. WHEN the FEMA flood map fails or times out, THE records service SHALL retry it once after a 600 ms backoff, inside the 9 second budget.
2. IF it fails again, THEN the ground floor card and the status row SHALL show a plain message, a retry button for that source only, and a link to the FEMA Flood Map Service Center viewer. The room SHALL never be blank.

### Requirement 9: The Pipe Test (the new feature)

**User Story:** as a visitor anywhere in the US, I want to check the pipe myself when the record cannot say, so that I can act today.

1. WHEN the service line record is lead, unknown, not covered, or a nearby count, THE basement SHALL offer "Check the pipe yourself", a short guide in EPA's own steps from "Protect Your Tap: A Quick Check for Lead" (`docs/sources/epa-protect-your-tap-2026-12-03.json`), with the source linked.
2. THE guide SHALL ask what the visitor found (plastic; orange like a penny and a magnet does not stick; hard to scratch and a magnet sticks; easy to scratch and a magnet does not stick; cannot tell) and SHALL answer with EPA's result for that choice, quoted without H4 words.
3. THE answer SHALL stay in the page's memory only, and SHALL never be sent anywhere.
4. WHEN the visitor gives an answer, THE water system request SHALL add one line saying what the visitor's own check found, marked as the visitor's own check, not a record.

### Requirement 10: Polish

1. Buttons SHALL scale to 0.97 when pressed, with named transitions (no `transition: all`), ease-out curves, and no animation on keyboard focus.
2. Hover styles SHALL apply only under `@media (hover: hover) and (pointer: fine)`.
3. THE type SHALL follow one scale with a ratio, with body text at 16 px or more; grey text SHALL be 16 px or more and at least 4.5:1.
4. THE palette SHALL come from the subject (dusk sky, slate roof, lamplight amber, wet earth, moss), with no violet accent.
5. THE source panel SHALL enter with a 200 ms fade and a scale from 0.96, off under reduced motion.

### Requirement 11: Records that agree with git

1. EACH spec 04 revision row dated 2026-12-04 SHALL get a new correction row; old rows SHALL not be rewritten.
2. THE README and the write-up SHALL say "approved by the user on Dec 3".

### Requirement 12: The cloud review's findings

1. THE README's "Judges: try it" SHALL include an offline path with commands and expected output.
2. THE README SHALL have a short power and MCP section with the install command and one example call.
3. `.kiro/settings/mcp.json` SHALL work when Kiro opens the repository root, and the README SHALL say so.
4. `explain_ghost` SHALL accept plain hazard words such as "radon", and its error SHALL list hazard codes as well as ghost names.
5. EVERY claim in the README SHALL carry its source or its measurement: the time to the house from the field study; the cache rules from spec 01; the Haiku price with its listing named or removed.
6. THE README's cost and redeploy detail SHALL move to `docs/server-version.md`, linked.

### Requirement 13: The submission text

1. THE demo script and the write-up (outside the repository, not committed) SHALL describe the server version as live, give the real test count and CI run, and hold one script only.
2. THE write-up's internal notes SHALL move to a separate notes file.
3. THE write-up's Kiro surfaces paragraph SHALL say how the cloud session differed from the local CLI and the IDE, with the command used, and that its network failures came from its sandbox.
4. EVERY figure in the README, the write-up and the demo script SHALL be real and cited, or measured by this project's code.
