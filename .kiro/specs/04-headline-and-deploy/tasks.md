# Spec 04: The headline number and deployment. Tasks

Built from requirements.md rev 0.1. No separate design: each task is a file or one command. Run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [ ] 1. CI
  - [ ] 1.1 `.github/workflows/ci.yml` with the steps in 04:3.1. Done when a run on main is green.
- [ ] 2. Static site
  - [ ] 2.1 `.github/workflows/pages.yml`. Done when the deploy job succeeds, or when its failure is the Pages setting and is reported.
- [ ] 3. Headline number
  - [ ] 3.1 `scripts/headline.ts` runs the grouped query once, normalizes with `normalizeCategory`, and prints the counts; the result goes into docs/headline.md and the page. Red: `scripts/headline.test.ts` sums a recorded grouped reply by normalized category.
- [ ] 4. Amplify Hosting
  - [ ] 4.1 `amplify.yml` for the monorepo app root `packages/web`. The deploy itself is an account step for the owner (04:4.2).
- [ ] 5. README
  - [ ] 5.1 The README in 04:5.
