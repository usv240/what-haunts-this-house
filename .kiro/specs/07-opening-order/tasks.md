# Spec 07: Tasks

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-04 | Kiro | First task list. |

- [x] 1. The opening order (requirement 1)
  - [x] 1.1 Tests 07:1.1 to 07:1.3 in `packages/web/test/first-screen.test.tsx`, 06:3.1 and 06:3.4 revised; the code in opening.ts, App.tsx and globals.css.
- [x] 2. The README, the field study and the friction log (requirement 2)
  - [x] 2.1 README top block and sections; field study scope; docs/kiro-feedback.md.
- [x] 3. The basement card while the records arrive (judge round 3, gap 10)
  - [x] 3.1 Red: `packages/web/test/basement-loading.test.ts` 07:3.1 failed (`expected 'Lead service line: not read. The lead...' to contain 'The EPA water system map is still answering.'`). Green: `serviceLineNote` in explain.ts; 21 passed in the three touched web test files.
- [x] 4. Surface fixes from judge round 3-2 (gaps 3 and 4)
  - [x] 4.1 globals.css: the 4 px and 6 px coloured left borders on the reach lines, the loading and refused notes and the haunted and counted room cards become a 1 px border all round (commit cc6f091); judge r3-3 found three left (quiet room cards, the Pipe Test result, the status rows), now also 1 px borders, with the status colour on the whole border; the New York number paragraph and the footer are capped at 70ch. No test can read a border's look, so the visual check is the check: `visual check ok` at 390, 768 and 1440 px, day and night; 101 web tests passed.

## Notes

### Task 1 (2026-12-04, Kiro CLI)

- The tests and the code were written in one step, under time pressure, so no Red run came first. Green: `first-screen.test.tsx` and `page.test.tsx`, 19 passed.
- The first visual check at 390 by 844 failed: `the address field is not fully in view: top 920, bottom 968 of 844 px`. With the reach lines after the form on a phone, `visual check ok`, with the field's bottom near 708 px.
- The PostTaskExec hook does not fire outside the spec task runner in the CLI; this run is logged by the ci run that closes it.

### Task 2 (2026-12-04)

- `scripts/field-study.test.ts` 06:1.6 revised for the new heading: 11 passed.

### CI

- Tasks 1 and 2 closed on ci run 47370867743 (https://github.com/usv240/what-haunts-this-house/actions/runs/47370867743) at c0d9ada. Task 3 on ci run 47371205288 at b47a963 (554 tests in 54 files). Task 4 on ci run 47377891516 (https://github.com/usv240/what-haunts-this-house/actions/runs/47377891516) at 0d4cde4, with pages run 47377891347 green.
- Judge reports: docs/agent-runs/judge-r3-1, judge-r3-2 and judge-r3-3 (2026-12-04); script judges script-judge-r3-1 to r3-3.
