# Spec 04: The headline number and deployment. Tasks

Built from requirements.md rev 0.2. No separate design: each task is a file or one command. Run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |
| 0.2 | 2026-12-04 | Kiro | Task 4 becomes the server version: 4.1 stays, new 4.2 to 4.5 for requirements 6 to 8, approved by the user on Dec 4, 2026. |

## Tasks

- [x] 1. CI
  - [x] 1.1 `.github/workflows/ci.yml` with the steps in 04:3.1. Done when a run on main is green.
- [x] 2. Static site
  - [x] 2.1 `.github/workflows/pages.yml`. Done when the deploy job succeeds, or when its failure is the Pages setting and is reported.
- [x] 3. Headline number
  - [x] 3.1 `scripts/headline.ts` runs the grouped query once, normalizes with `normalizeCategory`, and prints the counts; the result goes into docs/headline.md and the page. Red: `scripts/headline.test.ts` sums a recorded grouped reply by normalized category.
- [ ] 4. Server version
  - [x] 4.1 `amplify.yml` for the monorepo app root `packages/web`. The deploy itself is an account step for the owner (04:4.2).
  - [ ] 4.2 `packages/lambda/src/handler.ts` routes a function URL event to the three handlers (04:6.1, 04:6.2), and `MODEL_MAX_TOKENS` caps each model call (04:7.3). Red: `packages/lambda/test/handler.test.ts` and the max tokens test in `packages/web/test/server.test.ts`.
  - [ ] 4.3 `infra/template.json` (04:6.3 to 6.5, 04:7.1 to 7.5) and `npm run build:lambda`. Red: `packages/lambda/test/template.test.ts` reads the template and checks the role, the concurrency, the timeout, the CORS origin and the budget.
  - [ ] 4.4 The static site asks the function for model text (04:8). Red: tests in `packages/web/test/page.test.tsx` and `packages/web/test/layout.test.tsx` for the fallback, the stripped items, the marks and the CSP.
  - [ ] 4.5 Deploy, then test the deployed routes with the test address only (04:6.6). Done on a green CI run.
- [x] 5. README
  - [x] 5.1 The README in 04:5.

## Notes (2026-12-03, Kiro CLI)

- 1.1: CI runs 47056476660, 47058029816 and 47059678603 were green.
- 2.1: the first Pages run, 47059678610, deployed; https://usv240.github.io/what-haunts-this-house/ answered 200. A headless Edge run against the live site opened both samples, ran a live lookup of the test address (all sources answered or were skipped as expected, claims answered), opened a source panel, and found no horizontal scroll at 390 px or 1440 px.
- 4.1: `amplify.yml` is written. Top-level task 4 stays open: the deploy needs the owner's Amplify console steps, listed in the README.
