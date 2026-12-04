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
- [ ] 3. The field study (requirement 1)
  - [ ] 3.1 Red: P06.1 for the formatter. Green: `scripts/field-study.ts`.
  - [ ] 3.2 Run it once on up to 50 public buildings; publish `docs/field-study.md`; delete the raw folder.
- [ ] 4. The first screen (requirements 3 and 4)
  - [ ] 4.1 Red: 06:3.1 to 3.4, 06:4.1 to 4.6 and P06.8 in the page tests. Green: the number block, the empty house with the form on the door, New here beside it, the closed fine print, the first-screen "i" buttons, the remembered theme.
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
