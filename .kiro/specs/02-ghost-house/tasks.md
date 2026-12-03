# Spec 02: The ghost house. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Each subtask is test first, as in spec 01 ("How every task runs"), run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |
| 0.2 | 2026-12-03 | Kiro | Task 5: the phone layout, against requirements rev 0.2. |
| 0.3 | 2026-12-03 | Kiro | Task 6: fixes from a judge reading the live page, against requirements rev 0.3. |

## Tasks

- [x] 1. Pure view layer
  - [x] 1.1 Rooms and names
    - Red: `packages/web/test/rooms.test.ts`: `roomFor` is total and follows 02:3.2 for every kind and hazard; every name is distinct and passes the copy checks.
    - Green: `src/rooms.ts`.
    - _Criteria: 02:3.2, 02:3.4_
  - [x] 1.2 View model
    - Red: `packages/web/test/view.test.ts`: P02.1, P02.4 and P02.5 on generated bundles.
    - Green: `src/view.ts`.
    - _Criteria: 02:3.2, 02:3.5, 02:3.7, 02:5.1, 02:5.4. Properties: P02.1, P02.4, P02.5_
  - [x] 1.3 Terms
    - Red: `packages/web/test/terms.test.ts`: every term in 02:6.1 has a definition; each passes the copy checks and H4.
    - Green: `src/terms.ts`.
    - _Criteria: 02:6.1, 02:6.3_

- [x] 2. Samples
  - [x] 2.1 Recordings for the New York sample
    - Record, once, at the Delaware Park public-land point already in fixtures/README.md: the flood zone and the water system; the risk index for the tract in the edited geocoder fixture; the disaster declarations for its county. Counts only in notes. No claims recording, because a ZIP code with dates of loss is not committed. Run the fixture check on each file by hand (the PostFileSave hook does not fire in the CLI).
  - [x] 2.2 Sample clients
    - Red: `packages/web/test/samples.test.ts`: the Perdido sample gives the hurricane finding and four other hazard findings, the zone X quiet room, radon zone 3, the disaster quiet room, and the water letter fact; the New York sample gives the lead finding and radon zone 1; an unrecorded source shows the 02:2.5 message; no `fetch` is called.
    - Green: `src/samples.ts`, `sampleClient` in `src/clients.ts`.
    - _Criteria: 02:2.1 to 02:2.5_

- [x] 3. The page
  - [x] 3.1 App, House, SourcePanel, Toggletip
    - Red: `packages/web/test/page.test.tsx`: P02.2 and P02.3 on generated bundles rendered with `renderToStaticMarkup`; the first screen holds the framing line, the field, the "New here?" strip and the samples; each ghost button's accessible name is its name and line; every term has its toggletip.
    - Green: the components and `globals.css`.
    - _Criteria: 02:1.1 to 02:1.5, 02:3.1, 02:3.3, 02:3.6, 02:4.1 to 02:4.4, 02:5.2 to 02:5.6, 02:6.2. Properties: P02.2, P02.3_
  - [x] 3.2 Accessibility and contrast
    - Red: `packages/web/test/a11y.test.tsx`: axe-core on the idle page and both samples reports zero violations; `packages/web/test/contrast.test.ts`: every text pair in both themes is at least 4.5:1.
    - Green: fixes in the components and CSS.
    - _Criteria: 02:7.4, 02:7.6_

- [x] 4. Builds
  - [x] 4.1 Static and server builds
    - Both `next build` modes succeed in CI; the static build has the CSP meta tag and no `api` route; the server build has the three routes.
    - _Criteria: 02:8.1 to 02:8.3_

- [x] 5. Phone layout
  - [x] 5.1 Room markers and numbered cards
    - Red: `packages/web/test/layout.test.tsx`: P02.6 and 02:3.8.
    - Green: `MARKER_AT`, `roomNumbers` and `ghostBox` in `src/House.tsx`; the marker and card CSS.
    - _Criteria: 02:3.8. Properties: P02.6_
  - [x] 5.2 Visual check
    - `scripts/visual-check.ts`, run in CI after the static build. Done when a CI run on main is green.
    - _Criteria: 02:7.5_

- [x] 6. Fixes from a judge reading the live page
  - [x] 6.1 Explaining lines
    - Red: `packages/web/test/explain.test.tsx`: P02.7, P02.8, 02:1.6, 02:3.10, 02:3.11 and 02:4.5.
    - Green: `src/explain.ts`; `raisedBy`, `note` and room `notes` in `src/view.ts`; `panelFor`; the cards, list and panel.
    - _Criteria: 02:1.6, 02:3.8 to 02:3.11, 02:4.5. Properties: P02.7, P02.8_
  - [x] 6.2 Night theme in the browser
    - `scripts/visual-check.ts`: both themes, the source panel state, axe-core with contrast, ghost visibility and contrast, reduced motion. Done when a CI run on main is green.
    - _Criteria: 02:7.7_

## Notes (2026-12-03, Kiro CLI, third run)

- 6.1: Red run first with stubs in `src/explain.ts` and `panelFor`, so the suite loaded: 7 of 8 tests failed for the missing lines; the reporter logged the P02.7 and P02.8 failures. Green: 8 passed, and `npm test` passed 389 tests in 30 files.
- 6.1: the first green run found one wrong test assumption. The Orleans Parish recording has no declaration with incident type Flood (26 Hurricane, 4 Coastal Storm and others), so the Perdido flood note lists the inland flooding ghost and the NFIP claims line only. The test sets a Flood count by hand to cover that line.
- 6.2: the local run against the static build passed in all 32 views: 2 themes by 3 widths by the first screen, 2 samples and 2 open panels, plus 2 motion-allowed views with 5 animations running. axe-core found 0 violations with colour contrast on. The lowest ghost contrast against the drawing was 6.2:1 in the day theme and 8.3:1 at night.
- 6.2 done: CI run 47111002607 on commit a1f2319 was green, with the visual check passing in every view. Pages run 47111002536 deployed it, and the same check passed against the live site.
- The EPA Lead and Copper Rule Revisions page was read on Dec 3, 2026 before the line that cites it was written (docs/sources/verified.md Part 7).

## Notes (2026-12-03, Kiro CLI, second run)

- 5.1: Red run: 2 failed, because `roomNumbers` and the other exports did not exist yet; the reporter logged the P02.6 failure. Green: 2 passed with `--maxWorkers=1`, and the other web tests (18) still passed.
- 5.2: the first local run against the static build found the street label "street main" under the Pipe Keeper at 390 px. The label now reads in two short lines. The local run then passed at 390, 768 and 1440 px.
- 5.2 done: CI run 47065136864 on commit ec48924 was green, with the visual check passing in all 9 views (3 widths by the first screen and 2 samples). The same check passed against the live site after pages run 47065136728 deployed.

## Notes (2026-12-03, Kiro CLI)

- Tests: `packages/web/test/view.test.ts` (1.1 to 1.3, 2.2 and spec 01 task 16.2) and `packages/web/test/page.test.tsx` (3.1, 3.2). Both passed with `--maxWorkers=1`: 9 and 5 tests. The axe-core scan reports zero violations with colour contrast off, because jsdom cannot compute it; the contrast test checks the palette instead.
- These tasks were written with their tests in one step, with no separate Red run, for the Dec 4 deadline.
- 2.1: four recordings, counts only: flood 1 feature, water 1 feature, risk index 1 feature, Erie County declarations 27 rows. The fixture check was run by hand on each file and said `fixtures ok`.
- Quiet rooms are drawn as lit rooms in the drawing and as labelled lamps in each room's card under it, because 13 labels do not fit on the roof of a phone-sized drawing.
- The disaster marks are drawn on the attic door frame, one mark per year with a declaration.
- 4.1: both builds pass in CI run 47060327476. The static build carries the CSP meta tag and no api route; the server build lists /api/records, /api/claims and /api/words.
