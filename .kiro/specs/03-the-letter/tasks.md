# Spec 03: The letter. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Each subtask is test first, run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [ ] 1. Model check
  - [ ] 1.1 `checkModelText` and `chooseText`
    - Red: `packages/records/test/model-check.test.ts`: P03.1, P03.2; examples for each rejection rule.
    - Green: `src/model-check.ts`.
    - _Criteria: 03:4.3, 03:4.4. Properties: P03.1, P03.2_

- [ ] 2. Letter and request
  - [ ] 2.1 `buildLetter`, `buildWaterRequest`, `letterText`
    - Red: `packages/records/test/letter.test.ts`: P03.3, P03.4, P03.5; the Perdido example; the New York example with the lead finding.
    - Green: `src/letter.ts`.
    - _Criteria: 03:1.1 to 03:1.8, 03:2.1 to 03:2.3. Properties: P03.3, P03.4, P03.5_

- [ ] 3. Words route
  - [ ] 3.1 `handleWordsRoute` with a fake model
    - Red: `packages/records/test/words.test.ts`: a passing sentence is kept; a sentence with a made-up year is replaced; an unknown id is dropped; a model failure gives `{ words: {} }`; over-size bodies give 400; the rate limit applies; no record value is logged.
    - Green: `src/words.ts` and `packages/web/app/api/words/route.ts`.
    - _Criteria: 03:4.1, 03:4.2, 03:4.5, 03:4.7_

- [ ] 4. Page
  - [ ] 4.1 `Letter.tsx`
    - Red: in `packages/web/test/page.test.tsx`: the letter and request render with Copy buttons; the print button exists; the static build shows the 03:4.6 line.
    - Green: `src/Letter.tsx` and the print CSS.
    - _Criteria: 03:3.1, 03:3.2, 03:4.6_
