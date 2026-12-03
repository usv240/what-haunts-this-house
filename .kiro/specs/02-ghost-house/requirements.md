# Requirements Document

Spec 02: The ghost house.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, for the Dec 4 shipping scope that the user approved on Dec 3, 2026, on the condition that every ghost links to its public source record and nothing is invented. Built from docs/brief.md, .kiro/steering (product, design, copy, honesty) and spec 01 rev 0.8. |
| 0.2 | 2026-12-03 | Kiro | Criterion 3.8 and property P02.6: numbered room markers on the drawing and numbered room cards, because the quiet room labels do not fit a phone-sized drawing. Criterion 7.5 names the three widths the visual check opens. |
| 0.3 | 2026-12-03 | Kiro | Fixes from a judge reading the live page, approved in advance by the user on the condition that nothing is invented. Criteria 1.6, 3.9, 3.10, 3.11, 4.5 and 7.7, and properties P02.7 and P02.8: each ghost names the record that raised it; a quiet flood zone room says why it is quiet when other flood records are on file; the source panel of a hazard says how the ghost's rating is chosen; the page says the lead service line record covers New York State only and what an address elsewhere gets instead; the night theme gets the same browser check as the day theme. |

## Introduction

Spec 02 draws the record bundle from spec 01 as a house. Each finding is a ghost in the room where that hazard enters a house. Each quiet room is drawn lit and empty, with a label naming what was checked. Every ghost and quiet room opens a source panel with the record and the link to the public source.

The same page ships in two builds: the static site on GitHub Pages, where the browser reads the sources (spec 01 requirement 18), and the server version on Amplify Hosting, where the page posts to the records route.

Out of scope: the letter (spec 03), the headline number and deployment (spec 04), map tiles, raster images, accounts and saved searches.

## Glossary

| Term | Meaning |
|---|---|
| Ghost | The drawing and button for one finding (spec 01). |
| Quiet room | The drawing and label for one quiet room (spec 01). |
| Room | A part of the house: roof, attic, walls, ground floor, basement or yard. |
| Source panel | The panel that shows one item's line, record fields, version, fetch time and source link. |
| Sample | A built-in lookup that reads recorded replies from fixtures/ instead of the network. |
| Toggletip | An "i" button next to a term that shows a short plain definition when pressed. |

## Requirements

### Requirement 1: The first screen

**User Story:** as someone about to sign for a home, I want to see at once what the page does and where to type, so that I can start in seconds.

#### Acceptance Criteria

1. THE page SHALL open with a short framing paragraph that begins "Imagine you are about to sign for your first home." and states only what the page reads and from where.
2. THE page SHALL show one address field with a visible label and a submit button. At 390 px wide, both SHALL be visible without scrolling.
3. THE page SHALL show a "New here?" strip with three numbered steps: type an address, open each ghost to see its record and source, read the questions to ask before you sign.
4. IN the static build, THE page SHALL show the note required by 01:18.6 before the first lookup.
5. THE page SHALL offer the built-in samples (requirement 2) as buttons next to the field.
6. THE first screen SHALL say that the lead service line record covers New York State only, from the New York State Lead Service Line Inventory, and that an address in another state gets instead the water system that likely serves it, from EPA's service area map (source 6), with a link to EPA's rule that each water system keep an inventory of its service line materials.

### Requirement 2: Built-in samples

**User Story:** as a judge, I want to see ghosts with one click, even if a source is down, so that I can judge the interface.

#### Acceptance Criteria

1. THE page SHALL offer a sample for the test address 1300 Perdido St, New Orleans, LA 70112, built from the recorded fixtures for that address.
2. THE page SHALL offer a sample for "16 Example Ave", a New York example built from the edited fixtures in fixtures/ (the edited geocoder reply, the edited lead row, and the recordings at the same public-land point).
3. A sample SHALL run through the same records service as a typed address, with an HTTP client that answers only from the recorded fixtures and calls no network.
4. A sample SHALL be labelled on the page as a sample of recorded replies, with the recording date, and SHALL say that the New York sample's address and row are edited.
5. IF a sample has no recording for a source, THEN THAT source SHALL show "This sample has no recording for this source." as its message, and SHALL NOT be drawn as a ghost or a quiet room.

### Requirement 3: The house and its rooms

**User Story:** as a visitor, I want each record to appear where it would enter a house, so that the drawing explains the hazard.

#### Acceptance Criteria

1. THE house SHALL be drawn with inline SVG and CSS only, with no image downloads and no map tiles.
2. THE page SHALL place every finding and every quiet room in exactly one room by this table:

   | Item | Room |
   |---|---|
   | Service line | basement, at the pipe under the sink |
   | Radon | basement, at the cellar floor |
   | Flood zone | ground floor, rising from the floorboards |
   | Disaster history | attic, as dated marks on the beam, drawn still |
   | Hurricane, strong wind, tornado, hail, lightning | roof and shutters |
   | Wildfire | roof, as smoke at the eaves |
   | Cold wave, heat wave, winter weather, ice storm | walls and windows |
   | Inland flooding, coastal flooding, tsunami | ground floor |
   | Earthquake, landslide, avalanche, volcanic activity, drought | yard and foundation |

3. EACH ghost SHALL be a focusable button whose accessible name is the ghost's name followed by its line.
4. EACH ghost's name SHALL come from a fixed table of names, one per finding kind and hazard. Names may be playful. The line under the name SHALL be the item's line from the bundle, unchanged.
5. EACH quiet room SHALL be drawn lit and empty, with a label naming the record that was checked and its result.
6. THE page SHALL give a text equivalent of the house: the list of ghosts, then the list of quiet rooms, in the bundle's order, each with its line and a button that opens its source panel.
7. WHEN the bundle has no finding, THE house SHALL be drawn empty and the page SHALL show "No high ratings on these records." followed by the checked list (H4).
8. THE drawing SHALL carry one numbered marker for each room that holds a ghost, a quiet room or a room note (3.11), numbered from 1 in the order roof, attic, walls, ground floor, basement, yard. THE room cards under the drawing SHALL carry the same numbers and the labels. THE drawing SHALL hold no other text label for a room.
9. EACH ghost SHALL show, in its room card, in the list of ghosts and in its source panel, one line that names the record that raised it: the source, and the field value that made it a ghost (the hazard rating for the census tract, the flood zone at the address, radon zone 1, or the New York inventory record for the address or the street).
10. WHEN the flood zone room is quiet because the point is outside the special flood hazard area, AND the bundle holds an inland or coastal flooding ghost, an NFIP claims count above zero, or a disaster declaration with incident type "Flood", THE flood zone room card, its entry in the list of quiet rooms and its source panel SHALL say that it is quiet because the flood map puts the address outside the special flood hazard area, and SHALL list those other flood records, each with its own line or count from its record. THE flood zone chip SHALL name the zone instead of "quiet".
11. WHEN the New York inventory was skipped because the address is outside New York State, THE basement room card SHALL say that the lead service line record covers New York State only, and SHALL name the water system or systems that likely serve the address from EPA's map (H9), or say that EPA's map shows none, with a link to the source.

### Requirement 4: Source panels (H6)

**User Story:** as a visitor, I want to see the record behind each ghost, so that I can check it myself.

#### Acceptance Criteria

1. WHEN a ghost, a quiet room or a text equivalent entry is activated, THE page SHALL open its source panel.
2. THE source panel SHALL show the name, the line, every field of the item's record as recorded, the version where the item has one, the time it was read, and a link to the source record whose address starts with "https://".
3. THE source panel SHALL be a dialog that takes focus when it opens, closes with Escape and with a close button, and returns focus to the control that opened it.
4. THE page SHALL NOT render a ghost or quiet room without a non-empty https source link.
5. FOR a National Risk Index item, THE source panel SHALL show one line that says how the ghost's rating is chosen: a hazard is a ghost only when its own rating for the census tract is Very High or Relatively High, and RISK_RATNG, the tract's overall rating for all hazards together, does not choose the ghosts. THE line SHALL give both values from the record.

### Requirement 5: Facts on the page

**User Story:** as a visitor, I want the plain facts that matter before I sign, so that nothing is hidden in a drawing.

#### Acceptance Criteria

1. WHEN `floodInsuranceStatement` is true, THE page SHALL show "A federally backed mortgage for a building in a special flood hazard area requires flood insurance." WHEN it is false, THE page SHALL NOT show that sentence (H7).
2. THE page SHALL show the matched address (01:2.3) above the house.
3. THE page SHALL show each message from the bundle in source order, under the house.
4. THE page SHALL show the checked list: one row per record source, with its label, result and line (01:14.4).
5. WHILE the NFIP claims are pending, THE checked list SHALL show the pending line (01:13.4), and SHALL update once when the claims arrive or time out (01:10.12).
6. IF the records service refuses the address, THEN THE page SHALL show the refusal message and draw no ghost.

### Requirement 6: Terms explained

**User Story:** as a first-time buyer, I want each technical term explained where I read it, so that I understand the record.

#### Acceptance Criteria

1. EVERY term in this list, wherever it first appears in a section, SHALL have an "i" toggletip: flood zone, special flood hazard area, census tract, National Risk Index, disaster declaration, service line, galvanized requiring replacement, radon zone, community water system, NFIP claim.
2. THE toggletip SHALL be a button with the accessible name "About <term>", SHALL show its text in a live region when pressed, and SHALL hide it on a second press, on Escape, or when focus leaves.
3. EACH definition SHALL state what the source itself says the term means, and SHALL follow copy.md and honesty.md.

### Requirement 7: Costume, motion and themes

**User Story:** as a judge, I want a haunting interface that still works for everyone.

#### Acceptance Criteria

1. EACH ghost's motion SHALL show where its hazard enters the house, as listed in 02:3.2.
2. WHEN `prefers-reduced-motion: reduce` is set, ALL animation and transitions SHALL stop and each ghost SHALL show its final pose. No information SHALL be carried by motion alone.
3. THE page SHALL open in light mode. A "Night" toggle button with `aria-pressed` SHALL switch to dark mode. The choice SHALL be held in memory only.
4. BOTH themes SHALL meet WCAG 2.2 AA contrast: 4.5:1 for body text and 3:1 for large text and for the outlines of controls.
5. THE page SHALL work from 390 px to 1440 px wide with no horizontal scrolling. Touch targets SHALL be at least 44 px. AT 390, 768 and 1440 px, on the first screen and after each sample, no piece of text, ghost button or room marker SHALL overlap another (scripts/visual-check.ts).
6. AN axe-core scan of the page, before a lookup and after each sample, SHALL report zero violations.
7. IN both themes, AT 390, 768 and 1440 px, on the first screen, after each sample and with a source panel open, a headless browser check (scripts/visual-check.ts) SHALL find: zero axe-core violations with colour contrast on; every ghost button at least 44 px, inside the drawing and not faded, with its body or its outline at least 3:1 against the drawing behind its centre (WCAG 2.2 1.4.11); and, with reduced motion set, no running animation or transition on the page. WITH no motion preference, THE same check SHALL find the ghosts moving, so that it is reduced motion that stops them.

### Requirement 8: Privacy in the page (H8)

**User Story:** as a visitor, I want my address to stay with me.

#### Acceptance Criteria

1. THE page SHALL NOT put the address, ZIP code or point in the URL, in cookies, in `localStorage`, in `sessionStorage` or in any analytics.
2. THE page SHALL load no third-party script other than the geocoder reply in the static build (01:18.3).
3. THE static build SHALL set a Content Security Policy that allows scripts only from the site itself and from geocoding.geo.census.gov, and network calls only to the eight source hosts.

## Correctness properties

| Id | Property | Criteria |
|---|---|---|
| P02.1 | For any bundle, every finding is drawn as exactly one ghost button and every quiet room as exactly one quiet room, each in the room the table in 02:3.2 gives, with nothing else drawn. | 02:3.2, 02:3.5 |
| P02.2 | For any bundle, every ghost and quiet room in the rendered page has a source link that starts with "https://" and is not empty. | 02:4.2, 02:4.4, H6 |
| P02.3 | For any bundle, the rendered page text contains none of the H4 words, no em or en dash and no exclamation mark outside the visitor's own address. | 02:3.4, H4 |
| P02.4 | For any bundle, the flood insurance sentence appears if and only if `floodInsuranceStatement` is true. | 02:5.1, H7 |
| P02.5 | For any bundle with no finding, the page shows the quiet house line and a checked row for every record source. | 02:3.7, H4 |
| P02.6 | For any number of ghosts in each room, up to the most that room can hold, and any page width from 360 px to 1440 px, no room marker touches a ghost button or another marker. | 02:3.8, 02:7.5 |
| P02.7 | For any bundle, every ghost's raised-by line names its source and the value from its record that made it a ghost, and it appears in the room card, the list of ghosts and the source panel. | 02:3.9, H1, H3 |
| P02.8 | For any National Risk Index item with any hazard rating and any RISK_RATNG, the source panel shows the rating rule line with both values, and the item is a ghost if and only if its own rating is Very High or Relatively High. | 02:4.5 |
