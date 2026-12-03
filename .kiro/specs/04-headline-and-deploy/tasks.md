# Spec 04: The headline number and deployment. Tasks

Built from requirements.md rev 0.1. No separate design: each task is a file or one command. Run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [x] 1. CI
  - [x] 1.1 `.github/workflows/ci.yml` with the steps in 04:3.1. Done when a run on main is green.
- [x] 2. Static site
  - [x] 2.1 `.github/workflows/pages.yml`. Done when the deploy job succeeds, or when its failure is the Pages setting and is reported.
- [x] 3. Headline number
  - [x] 3.1 `scripts/headline.ts` runs the grouped query once, normalizes with `normalizeCategory`, and prints the counts; the result goes into docs/headline.md and the page. Red: `scripts/headline.test.ts` sums a recorded grouped reply by normalized category.
- [ ] 4. Amplify Hosting
  - [x] 4.1 `amplify.yml` for the monorepo app root `packages/web`. The deploy itself is an account step for the owner (04:4.2).
- [x] 5. README
  - [x] 5.1 The README in 04:5.

## Notes (2026-12-03, Kiro CLI)

- 1.1: CI runs 47056476660, 47058029816 and 47059678603 were green.
- 2.1: the first Pages run, 47059678610, deployed; https://usv240.github.io/what-haunts-this-house/ answered 200. A headless Edge run against the live site opened both samples, ran a live lookup of the test address (all sources answered or were skipped as expected, claims answered), opened a source panel, and found no horizontal scroll at 390 px or 1440 px.
- 4.1: `amplify.yml` is written. Top-level task 4 stays open: the deploy needs the owner's Amplify console steps, listed in the README.
