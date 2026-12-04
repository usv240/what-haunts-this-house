# Spec 06: The field study, the first screen and the judge 2 fixes. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Working rules for every task:

- Mark a subtask `[-]` before starting it and `[x]` when its Done line holds.
- Test first: write the failing test, run it, see it fail for the right reason, then write the code. Say in the notes if a step was written with its test in one step.
- Run only the test files a subtask touches, with `npx vitest --run --no-file-parallelism --maxWorkers=1 <files>`. Never start watch mode. `npm run typecheck` must pass.
- Before a heavy step (a build, a browser check), check the commit charge. If it is within 2 GB of its limit, wait. Never stop a process you did not start.
- Tests never call the network. Fixtures hold only the test address 1300 Perdido St, New Orleans, LA 70112, the placeholder street EXAMPLE, or statistics replies with no address.
- Never edit `.kiro/EVIDENCE.md` by hand. The IDE hooks do not fire in the CLI: run `node scripts/check-fixture.ts --all` by hand after any fixture change, and say so in the notes.
- No emojis, em or en dashes or exclamation marks in project text. Commit messages plain, no Co-Authored-By lines, no tool credits. Push after each commit. A green ci run closes each top-level task; its URL goes in the notes.
- Nothing made up. Every figure comes from a source fetched in this spec's run, with its URL, or from this project's own code.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [x] 1. Spec and research
  - [x] 1.1 `docs/research/judge-2.md`, `docs/research/lsl-sources.md`, `docs/sources/epa-protect-your-tap-2026-12-03.json`, `docs/agent-runs/cloud-judge-what-haunts-this-house-2026-12-03.md`, and this spec. Done when committed and pushed.
- [x] 2. Lead service line counts near the address (requirement 2)
  - [x] 2.1 verified.md Part 7 with the seven layers, the calls and the results; data.md source 9; honesty.md H10; design.md steering on the theme.
  - [x] 2.2 Red: P06.2 and 06:2.1 to 2.7 tests over statistics fixtures. Green: `lsl-nearby.ts`, the service step, the basement card, the letter fact, the link to the system's lookup page.
  - [x] 2.3 The population served by the covered systems, read from EPA's boundaries layer, in `docs/headline.md` and on the page.
- [-] 3. The field study (requirement 1)
  - [x] 3.1 Red: P06.1 for the formatter. Green: `scripts/field-study.ts`.
  - [x] 3.2 Run it once on up to 50 public buildings; publish `docs/field-study.md`; delete the raw folder.
- [-] 4. The first screen (requirements 3 and 4)
  - [x] 4.1 Red: 06:3.1 to 3.4, 06:4.1 to 4.6 and P06.8 in the page tests. Green: the number block, the empty house with the form on the door, New here beside it, the closed fine print, the first-screen "i" buttons, the remembered theme.
- [ ] 5. The house wakes up, and the flood map recovers (requirements 5 and 8)
  - [ ] 5.1 Red: P06.3 and P06.5. Green: the progress callback, `retrySource`, the NFHL retry.
  - [ ] 5.2 Red: 06:5.2 to 5.6 and 06:8.2 in the page tests. Green: status rows, lighting rooms, staggered entrances, live region, the FEMA viewer link.
- [ ] 6. Labels and voice lines (requirements 6 and 7)
  - [ ] 6.1 Red: P06.6 and 06:6.1 to 6.3. Green: the attic count and tally marks, one rating sentence per ghost, the "i" buttons in place.
  - [ ] 6.2 Red: P06.4 and 06:7.1 to 7.6. Green: `voice-check.ts`, the words route and prompt, the page, no model text in the letter. Redeploy the function and check it with the test address only.
- [ ] 7. The Pipe Test (requirement 9)
  - [ ] 7.1 Red: P06.7 and 06:9.1 to 9.4. Green: the stepper, EPA's results, the letter line.
- [ ] 8. Polish and the browser checks (requirement 10)
  - [ ] 8.1 Palette, type scale, press feedback, hover gating, panel entrance.
  - [ ] 8.2 The visual check at 390, 768 and 1440 px, light and night, for every changed state; baselines and README screenshots updated; axe at zero.
- [ ] 9. Records and the cloud review (requirements 11 and 12)
  - [ ] 9.1 Spec 04 correction rows; README dates.
  - [ ] 9.2 README judges path, power and MCP section, `docs/server-version.md`, cited claims; `mcp.json` path; `explain_ghost` plain words.
- [ ] 10. The submission text (requirement 13), outside the repository.

## Notes

### Task 2 (2026-12-03, Kiro CLI)

Subtasks 2.2 and 2.3, test first.

- Red run 1, `npx vitest --run --no-file-parallelism --maxWorkers=1 packages/records/test/lsl-nearby.test.ts packages/web/test/nearby.test.tsx`: 2 files failed. `lsl-nearby.test.ts` (11 tests: P06.2 and 06:2.1 to 2.4, 2.6 to 2.8) did not load: "Cannot find module '../src/sources/lsl-nearby.ts'". `nearby.test.tsx`: 7 of 7 failed, 6 with "Cannot read properties of undefined (reading 'find')" because `COVERED_SYSTEMS` was not exported yet, and 06:2.8 with "expected undefined" because `POPULATION_LINE` did not exist. The right reasons: the adapter, the bundle field and the page line were missing.
- Green run 1: `lsl-nearby.test.ts` 11 of 11 passed; `nearby.test.tsx` 7 of 7 passed. `npm run typecheck` passed.
- Red run 2: a new test, 06:2.1 for the static site's `connect-src`, failed with "expected [ 'connect-src', ... ] to include 'https://services2.arcgis.com'": the static page's CSP would have blocked four of the seven layer hosts. Green run 2: `layout.tsx` adds each covered layer's origin; `nearby.test.tsx` 8 of 8 and `words-client.test.tsx` passed (20 tests).
- Final run, `npx vitest --run --no-file-parallelism --maxWorkers=1 packages/records/test packages/web/test scripts/property-ids.test.ts`: 27 files, 362 tests, 361 passed. The one failure is 05:6.3 in `scripts/property-ids.test.ts`, which lists P06.1 and P06.3 to P06.8 as untested. Later tasks add them. P06.2 is no longer listed.
- Files: `packages/records/src/sources/lsl-nearby.ts` (new: the covered list keyed by PWSID with layer, class fields and sides, OID field, name, lookup page, update text and population; the count-only URL; the parser; the page, checked and letter lines), `types.ts` (`NearbyResult`, `RecordBundle.nearby`, a `nearby` checked row), `service.ts` (source 9 starts when source 6 answers, inside the 9 second budget with the 5 second timeout, cached 24 hours by a hash of the PWSID and point; one log event with source, kind, status and duration only), `deps.ts` and `cache.ts` (the `nearby` log source and cache key), `letter.ts` (the letter fact), `index.ts`; `packages/web/src/explain.ts` (`nearbyNote`, `POPULATION_LINE` and its link), `view.ts`, `House.tsx`, `App.tsx` (the population line on the first screen), `app/layout.tsx` (CSP); tests `packages/records/test/lsl-nearby.test.ts` and `packages/web/test/nearby.test.tsx`; `docs/headline.md` (the population calls and replies, copied from verified.md Part 7); `powers/haunted-records/server/haunted-records-mcp.mjs` (rebuilt, because packages/mcp bundles the records service).
- `.kiro/steering/data.md`: the Dallas field read "\bothsidesstatus" with a backspace character in place of the "b", and "its count `n`" had a line break in place of "`n`". Both fixed to match verified.md Part 7.
- A checked row for source 9 is added only when a covered layer was read, so an address outside the seven systems keeps the seven rows of spec 01. When the water system names two covered systems at one point, the first in the covered list is read.
- Run by hand: `npm run typecheck`; `npm run build:mcp` and `npm run check:mcp` (the bundle matches); `node scripts/privacy-sweep.ts` (4 findings, all in files this task did not touch: `.kiro/agents/privacy-warden.md`, `.kiro/steering/fixtures.md`, `docs/agent-runs/privacy-warden-2026-12-03.md`); `npm run build:pages` after a commit charge check (59,114,216 KB used of 66,331,152 KB, 6.88 GB free), which compiled and exported, with the layer hosts in the built page's CSP. No fixture changed, so `node scripts/check-fixture.ts --all` was not needed.
- Also run: `npx vitest --run --no-file-parallelism --maxWorkers=1 packages/lambda/test packages/mcp`, 6 files, 33 tests passed.
- Not done here: the server version's Lambda function is not rebuilt or redeployed. Until it is, its records route answers without a `nearby` field, which the page and the letter read as not covered.
- Pushed as 6fda84b. The ci run is pending: https://github.com/usv240/what-haunts-this-house/actions/runs/47292069243. It is expected to fail on 05:6.3 alone, as the run for 0f836b1 did (https://github.com/usv240/what-haunts-this-house/actions/runs/47230982815), until tasks 3 to 7 add P06.1 and P06.3 to P06.8. Its result goes here when it ends.

### Task 4 (2026-12-04, Kiro CLI)

Subtask 4.1, test first.

- Red run 1, `npx vitest --run --no-file-parallelism --maxWorkers=1 packages/web/test/first-screen.test.tsx`: the file did not load, "Cannot find module '../src/opening.ts'". The right reason: the opening constants and the theme store did not exist. This run covers P06.8 and 06:4.6 too.
- Red run 2, the same file, after adding the pure modules `src/opening.ts` (the cited figures) and `src/theme.ts` (the store) with their tests in one step: 9 of 11 failed, each because the page did not have the new part yet ("not found" for the CDC, Census and personal lines; no `.opening`, no `.first-house`, no closed `details`; no clamp rule in `globals.css`; no 06:4.4 check in `scripts/visual-check.ts`). 06:4.6 and P06.8 passed, because the store and the button label were already right.
- Green run: `first-screen.test.tsx` 11 of 11 passed. Then `npx vitest --run --no-file-parallelism --maxWorkers=1 packages/web/test scripts/property-ids.test.ts`: 10 files, 65 tests, 64 passed. The one failure is 05:6.3, which now lists P06.3 to P06.7 as untested (P06.8 is no longer listed). `npm run typecheck` passed.
- Tests changed because the spec changed them: `page.test.tsx` 02:1.1 checks the number and its EPA citation in place of the old framing line, which requirement 3 replaced; `view.test.ts` 02:6.1 expects 11 terms, with "lead service line" added for 06:4.5.
- Files: `packages/web/src/opening.ts` (new: the four figures, their lines and links, the personal line and the house line), `src/theme.ts` (new: `readTheme`, `writeTheme`, `nextTheme`, `themeLabel`, `browserStorage`; key `whth-theme`, only "night" or "light", guarded for no window and storage errors), `src/App.tsx` (the opening block, the empty house with the form on its doorstep, New here in the opening, one closed `details` "What this page reads and keeps" with the New York only note, the LCRR line, `POPULATION_LINE` and the privacy notes; the brand is the page's h1; the theme button reads "Night" or "Day" with `aria-pressed`, and the stored theme is read after load; `PRIVACY_NOTE` now names the one stored value), `src/House.tsx` (`EmptyHouse`, the same drawing with no ghosts, no marks and no room numbers; gradient ids take a prefix so two drawings never share an id), `src/terms.ts` ("lead service line"), `app/globals.css` (the opening grid: number beside a small house on a phone, copy beside the house on a tablet, number and copy left and house right at 900 px and up, the doorstep card with a notch under the front door; the display number `clamp(61px, 6.7vw, 96px)`; opening text 16 px on a phone, 17 px from 900 px), `README.md` (the privacy line: the page now stores the theme key), `scripts/visual-check.ts` (below), tests `packages/web/test/first-screen.test.tsx` (new), `page.test.tsx`, `view.test.ts`.
- `scripts/visual-check.ts`: each view starts with local storage cleared; 390 px is checked at 390 by 844; new check 06:4.4 at 390 by 844 and 1440 by 900 (the number, the house and the address field fully in view at the top); new check 06:4.6 in the night views (storage holds only `whth-theme=night`, and the night theme and the "Day" label survive a reload); text inside a closed `details` is not counted for overlaps; a browser profile that Windows still holds at the end is reported, not thrown.
- Browser check, after a commit charge check (57,945,748 KB used of 66,331,152 KB, 8.0 GB free): `npm run build:pages`, then `node scripts/visual-check.ts --shots visual-check`: "visual check ok", every view ok at 390, 768 and 1440 px in day and night, axe 0, including 06:4.4 and 06:4.6. Two earlier runs failed and were fixed: the 96 px number's glyphs touched the line under it (line height 1.2), and the address field sat at 895 then 810 px of 844 at 390 px (the house moved beside the number, the opening set at 16 px). Screenshots of the first screen at 390 and 1440 in day and night were read by eye. `docs/screenshots` is left for task 8.2.
- Left open: at 390 px the house is drawn beside the number, about 130 px wide, not under the form. Under the form it would start below 844 px, and requirement 4.4 needs it in the first screenshot. The empty house stays above the results after a lookup; task 5 wakes it up. No fixture changed.

### Task 3 (2026-12-04, Kiro CLI)

Subtasks 3.1 and 3.2, test first.

- Red run, `npx vitest --run --no-file-parallelism --maxWorkers=1 scripts/field-study.test.ts`: the file did not load, "Cannot find module './field-study.ts'". The right reason: the script did not exist. The file holds P06.1 (fast-check, 200 runs: for any sampled buildings with names, house numbers, streets, ZIP codes, coordinates, OSM ids and URLs, and any results, the report holds none of them) and 06:1.1, 06:1.2, 06:1.4, 06:1.5 and 06:1.6 example tests (11 tests).
- Green run, the same command: 11 of 11 passed. `npm run typecheck` passed. After the Overpass instance list and the Washington, DC boundary change below, the same file passed again, 11 of 11, and `npm run typecheck` passed.
- `scripts/field-study.ts`: pure steps (`qualifies`, `pickEvenly`, `addressLine`, `nearestRank`, `HostThrottle`, `aggregate`, `formatReport`) and a main. The main reads the page's own view model by a path the type checker does not follow, because `view.ts` reaches `.tsx` files; it imports cleanly in Node. The npm script `field-study` runs it.
- Usage policies read before the run: the Overpass public instances list (https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances) and, for the Census geocoder, its documentation page and the Census Bureau API terms of service. Both are cited in `docs/field-study.md`.
- Run 1 stopped before any lookup: the main Overpass instance answered HTTP 502 twice and the Private.coffee instance answered with a body that was not JSON. Both status pages failed too. The script then got the two other keyless instances the policy page lists as open to any project (VK Maps, dresel.systems North America). Run 2 stopped at the Washington, DC boundary check: in OSM, the District's Wikidata id Q61 sits on a boundary=place relation, not an administrative one. The script now asks for the place boundary for DC only. No lookup ran in runs 1 and 2, and each deleted the raw folder.
- Run 3, `node scripts/field-study.ts`, 2026-12-04 from 03:02 local time (UTC minus 5), 11 min 34 s. The main Overpass instance answered all eight areas, four of them after the 30 s retry (HTTP 502 first). 2,379 qualifying candidates, 50 sampled.
- Headline numbers: 48 of 50 houses drawn; the geocoder could not match 2 of 50, and failed or timed out on none; median time to the house 2.0 s, 90th percentile 5.5 s; 288 of 288 rooms showed at least one record (cannot tell: 2 of 50). The FEMA flood map timed out on 6 of 50 lookups; the nearby counts timed out on 5 of the 30 lookups that read a covered layer; every other source answered every lookup it was asked.
- The rooms share is 100 percent by construction: the risk index gives a ghost or a quiet room for each of 18 hazards across the roof, walls, ground floor and yard, the radon zone fills the basement and the disaster declarations fill the attic. Any lookup where those three answer fills all six rooms. It is published as it is.
- Checked by hand: `docs/field-study.md` holds no building name, address, number with a street, ZIP code, coordinates, OSM id or sampled page URL. Its only URLs are the policy pages, the Overpass endpoints and the project's repository in the User-Agent. `node scripts/privacy-sweep.ts`, with the new files staged so the sweep reads them: 6 findings, none in the files this task touched (`.kiro/agents/privacy-warden.md`, `.kiro/steering/fixtures.md`, `docs/agent-runs/privacy-warden-2026-12-03.md` twice, `packages/web/src/opening.ts` and `packages/web/out/index.html` from task 4.1). `.cache/field-study/` is gone after the run.
- Files: `scripts/field-study.ts` (new), `scripts/field-study.test.ts` (new), `docs/field-study.md` (new), `package.json` (the `field-study` script). No fixture changed.
- Left open: the top-level task 3 waits for a green ci run, which still fails on 05:6.3 until tasks 5 to 7 add P06.3 to P06.7. The report does not count the Overpass retries; they are in this note.
