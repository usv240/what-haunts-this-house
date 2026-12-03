# Spec 02: The ghost house. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Each subtask is test first, as in spec 01 ("How every task runs"), run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [ ] 1. Pure view layer
  - [ ] 1.1 Rooms and names
    - Red: `packages/web/test/rooms.test.ts`: `roomFor` is total and follows 02:3.2 for every kind and hazard; every name is distinct and passes the copy checks.
    - Green: `src/rooms.ts`.
    - _Criteria: 02:3.2, 02:3.4_
  - [ ] 1.2 View model
    - Red: `packages/web/test/view.test.ts`: P02.1, P02.4 and P02.5 on generated bundles.
    - Green: `src/view.ts`.
    - _Criteria: 02:3.2, 02:3.5, 02:3.7, 02:5.1, 02:5.4. Properties: P02.1, P02.4, P02.5_
  - [ ] 1.3 Terms
    - Red: `packages/web/test/terms.test.ts`: every term in 02:6.1 has a definition; each passes the copy checks and H4.
    - Green: `src/terms.ts`.
    - _Criteria: 02:6.1, 02:6.3_

- [ ] 2. Samples
  - [ ] 2.1 Recordings for the New York sample
    - Record, once, at the Delaware Park public-land point already in fixtures/README.md: the flood zone and the water system; the risk index for the tract in the edited geocoder fixture; the disaster declarations for its county. Counts only in notes. No claims recording, because a ZIP code with dates of loss is not committed. Run the fixture check on each file by hand (the PostFileSave hook does not fire in the CLI).
  - [ ] 2.2 Sample clients
    - Red: `packages/web/test/samples.test.ts`: the Perdido sample gives the hurricane finding and four other hazard findings, the zone X quiet room, radon zone 3, the disaster quiet room, and the water letter fact; the New York sample gives the lead finding and radon zone 1; an unrecorded source shows the 02:2.5 message; no `fetch` is called.
    - Green: `src/samples.ts`, `sampleClient` in `src/clients.ts`.
    - _Criteria: 02:2.1 to 02:2.5_

- [ ] 3. The page
  - [ ] 3.1 App, House, SourcePanel, Toggletip
    - Red: `packages/web/test/page.test.tsx`: P02.2 and P02.3 on generated bundles rendered with `renderToStaticMarkup`; the first screen holds the framing line, the field, the "New here?" strip and the samples; each ghost button's accessible name is its name and line; every term has its toggletip.
    - Green: the components and `globals.css`.
    - _Criteria: 02:1.1 to 02:1.5, 02:3.1, 02:3.3, 02:3.6, 02:4.1 to 02:4.4, 02:5.2 to 02:5.6, 02:6.2. Properties: P02.2, P02.3_
  - [ ] 3.2 Accessibility and contrast
    - Red: `packages/web/test/a11y.test.tsx`: axe-core on the idle page and both samples reports zero violations; `packages/web/test/contrast.test.ts`: every text pair in both themes is at least 4.5:1.
    - Green: fixes in the components and CSS.
    - _Criteria: 02:7.4, 02:7.6_

- [ ] 4. Builds
  - [ ] 4.1 Static and server builds
    - Both `next build` modes succeed in CI; the static build has the CSP meta tag and no `api` route; the server build has the three routes.
    - _Criteria: 02:8.1 to 02:8.3_
