# Design judge: design sprint, Dec 4, 2026

Read-only run at commit b273ecc. Rubric: craft-floor.md, design-taste-frontend, emil-design-eng, .kiro/steering/design.md.

## Score

3.9. The house is now the main image, the ghosts have their own forms and the old tells are gone, but the phone first screen, the modal and the opening hierarchy still hold it back. Change from 3.4: up 0.5.

## Passes

| Rule (file) | Evidence |
|---|---|
| "Each ghost's form comes from its hazard" (design.md) | lead ghost is a drop at the pipe, radon a wisp at the cellar floor, flood ghost rises from a blue water band at the door, hail a cloud with falling stones, the Shutter Puller holds a shutter (crop-day-1440-house, crop-day-1440-house-ny). Before, all five were one sheet. |
| "One dominant image" (taste laws) | the first house fills about half the first screen at 1440 (day-1440-first), up from about a quarter (before/day-1440-first) |
| "A system display face... as the display voice" (craft-floor Refuse) | Fraunces 800 self-hosted with `font-display: swap` (globals.css 331 to 341); "4 million" and the title (day-1440-first) |
| "Unicode glyphs standing in for an icon system" (craft-floor Refuse) | the italic "i" is now a drawn circled icon (day-1440-first, form note) |
| "Same-size cards... Section numbers" (craft-floor Refuse) | "New here?" is one sentence, the three numbered cards are gone (day-1440-first vs before) |
| "A colored border-left above 1px" (craft-floor Refuse) | no `border-left` or `border-right` left in globals.css; room cards sit on a tone step (crop-day-1440-house) |
| "No hairline dividers" (taste house rules) | the rule above "One number from the New York inventory" is gone (day-1440-first vs before) |
| "No blank stretches taller than half a screen" (taste house rules) | `.house-wrap > .house { position: sticky }` (globals.css 531 to 534) fills the old 700 px void |
| Nielsen 8, minimalist design (critique) | Ghosts and Quiet rooms folded into one closed "Every ghost and quiet room, as a list"; page 5,530 px at 1440 (was 7,401) and 8,013 px at 390 (was 11,014) (day-1440-sample-1, day-390-sample-1) |
| "Strong ease-out" and "never scale(0)" (emil-design-eng) | `cubic-bezier(0.23, 1, 0.32, 1)` on ghost entry, buttons and panel (globals.css 192, 930, 1262); staggered 60 ms per ghost (931) |
| Reduced motion: "each ghost shows its final pose" (design.md) | `animation: none; transition: none` and `.ghost-svg { transform: none; opacity: 1 }` (globals.css 934 to 945) |

## Fails

| Rule (file) | Evidence | Fix |
|---|---|---|
| "A modal for a task that needs neither interruption nor protected focus" (craft-floor Refuse) | the source panel covers the house and says the same thing three times: record line, "Raised by the FEMA National Risk Index...", rule paragraph (day-1440-sample-1-panel) | drop the "Raised by" line (explain.ts 72 to 80); later, a side sheet beside the house |
| "Hierarchy: roles distinguishable at a glance" (typeset) | the field study lead is 1.25rem at weight 650 in a panel and competes with "4 million" and the bold opening (globals.css 378 to 381; day-1440-first, night-390-first) | set it to body size and weight |
| Repetition (critique, cognitive load) | the 2,013,360 figure in the opening is repeated in "One number from the New York inventory" at the foot (App.tsx 536; day-1440-first) | remove the section or fold it into the opening citation |
| "the address field and the first ghost are visible without scrolling on a phone" (design.md) | after a lookup at 390 the result house sits about 1,800 px down; the first-screen house is a 115 px thumbnail with a white gap beside "Source:" (day-390-first, day-390-sample-1) | hide the empty opening house after a lookup and scroll to the result house |
| "Run the real copy at every breakpoint and fix what overflows" (craft-floor Type) | the sample address is clipped at "LA 70" in the field at 1440 (day-1440-first) | let the button wrap under the field |
| Two houses (taste, one dominant image) | after a lookup the page shows the empty first house and then the haunted one (day-1440-sample-1) | collapse the opening house once results arrive |
| "Browser surfaces... caret, custom scrollbars" (craft-floor) | no `caret-color` or `scrollbar-color` in globals.css | add both from the palette |
| Ghost forms, partial (design.md) | the Frost on the Glass, the Spark on the Ridge and the Shutter Puller are still the sheet with an accessory (crop-day-1440-house) | redraw those three by their entry point |
| Empty left column (taste house rules) | about 300 px of blank paper under "New here?" beside the form (day-1440-first) | move the New York number there or end the column with the form |

## Top 3 fixes

1. Clipped address and hierarchy, 10 min. In packages/web/app/globals.css line 239 change `.lookup input { flex: 1 1 260px }` to `flex: 1 1 100%`, so the button wraps under the field and "LA 70112" shows. At lines 378 to 381 set `.reach .field` to `font-size: 1rem; font-weight: 400`, so "4 million" leads alone. Rerun the visual check for the 390 by 844 field rule.
2. Source panel repeats itself, 15 min. In packages/web/src/explain.ts lines 72 to 80, stop returning the "Raised by..." sentence when the record line above it states the same rating, and update its test. The panel then reads: the record, the rule, the table, the link.
3. Repeated New York number, 10 min. In packages/web/src/App.tsx at line 536, remove the "One number from the New York inventory" section, or move its single counts line into the opening citation. This shortens every page and fixes the empty left column below "New here?" at 1440.
