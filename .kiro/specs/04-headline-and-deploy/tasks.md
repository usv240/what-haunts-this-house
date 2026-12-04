# Spec 04: The headline number and deployment. Tasks

Built from requirements.md rev 0.2. Each task is a file or one command, so design.md holds only the correctness properties (P04.1). Run in the CLI as spec 01 tasks.md "Running in the CLI" says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |
| 0.2 | 2026-12-04 | Kiro | Task 4 becomes the server version: 4.1 stays, new 4.2 to 4.5 for requirements 6 to 8, approved by the user on Dec 4, 2026. |
| 0.3 | 2026-12-04 | Kiro | Correction: rev 0.2 above, dated 2026-12-04, was written on 2026-12-03 at 10:34 EST, per git log, and tasks 4.2 to 4.5 were done from 10:39 to 10:57 EST that day. The commits are 4a92209 for the row and be69fbb to 4bb44dc for the tasks. The approval it cites was given by the user on Dec 3, 2026, not Dec 4. Rev 0.2 is left as it was written. |

## Tasks

- [x] 1. CI
  - [x] 1.1 `.github/workflows/ci.yml` with the steps in 04:3.1. Done when a run on main is green.
- [x] 2. Static site
  - [x] 2.1 `.github/workflows/pages.yml`. Done when the deploy job succeeds, or when its failure is the Pages setting and is reported.
- [x] 3. Headline number
  - [x] 3.1 `scripts/headline.ts` runs the grouped query once, normalizes with `normalizeCategory`, and prints the counts; the result goes into docs/headline.md and the page. Red: `scripts/headline.test.ts` sums a recorded grouped reply by normalized category.
- [x] 4. Server version
  - [x] 4.1 `amplify.yml` for the monorepo app root `packages/web`. The deploy itself is an account step for the owner (04:4.2).
  - [x] 4.2 `packages/lambda/src/handler.ts` routes a function URL event to the three handlers (04:6.1, 04:6.2), and `MODEL_MAX_TOKENS` caps each model call (04:7.3). Red: `packages/lambda/test/handler.test.ts` and the max tokens test in `packages/web/test/server.test.ts`.
  - [x] 4.3 `infra/template.json` (04:6.3 to 6.5, 04:7.1 to 7.5) and `npm run build:lambda`. Red: `packages/lambda/test/template.test.ts` reads the template and checks the role, the concurrency, the timeout, the CORS origin and the budget.
  - [x] 4.4 The static site asks the function for model text (04:8). Red: `packages/web/test/words-client.test.tsx` for the fallback, the stripped items, the marks, the privacy note and the CSP.
  - [x] 4.5 Deploy, then test the deployed routes with the test address only (04:6.6). Done on a green CI run.
- [x] 5. README
  - [x] 5.1 The README in 04:5.

## Notes (2026-12-03, Kiro CLI)

- 1.1: CI runs 47056476660, 47058029816 and 47059678603 were green.
- 2.1: the first Pages run, 47059678610, deployed; https://usv240.github.io/what-haunts-this-house/ answered 200. A headless Edge run against the live site opened both samples, ran a live lookup of the test address (all sources answered or were skipped as expected, claims answered), opened a source panel, and found no horizontal scroll at 390 px or 1440 px.
- 4.1: `amplify.yml` is written. Top-level task 4 stays open: the deploy needs the owner's Amplify console steps, listed in the README.

## Notes (2026-12-04, Kiro CLI)

- Bedrock check before any code: `aws bedrock get-foundation-model-availability` for `anthropic.claude-haiku-5-5` in us-east-1 gave authorization AUTHORIZED, entitlement AVAILABLE and region AVAILABLE. The inference profile `us.anthropic.claude-haiku-5-5` is ACTIVE and routes to us-east-1, us-east-2 and us-west-2. A Converse call capped at 10 output tokens answered through the profile. No console form was needed.
- 4.2 Red: `npx vitest --run --maxWorkers=1 packages/lambda/test/handler.test.ts packages/web/test/server.test.ts` gave 8 failed of 12. The first reasons were `TypeError: route is not a function` (handler.ts held only `export {}`) and `expected undefined to be 1000` (no `MODEL_MAX_TOKENS` yet). Green: 12 passed, and typecheck passed.
- 4.3 Red: `packages/lambda/test/template.test.ts` failed with `ENOENT` for infra/template.json. Green: 6 passed. `npm run build:lambda` bundles the handler with rolldown 1.2.19, which was already in the lock file through Vite and is now a direct dev dependency at the same version. The bundle answered a local call on an unknown path with 404.
- No task entry was written to the log, for the reason in spec 01 tasks.md "Running in the CLI".
- Live check of the deployed function, before task 4.4: the words route gave no model text in 616 ms, and the log held one `records-route` `error` line. A local call with the same request gave `ValidationException` (HTTP 400): Claude Haiku 5.5 refuses a `temperature` setting. Red: `04:6.6 the request sets no temperature` failed with `expected { maxTokens: 1000, temperature: 0.2 } to deeply equal { maxTokens: 1000 }`. Green after the setting was dropped. The model then copied each template line word for word, so no line counted as model text. Red: `04:6.6 asks the model to reword the template line` failed on the old prompt. Green after the prompt asked for a rewording; the rewordings for the test address passed the model check.
- 4.4 Red: `packages/web/test/words-client.test.tsx` gave 10 failed of 11. The first reasons were `TypeError: wordsUrl is not a function` and, for P04.1, a property failure because `App` took no `initialWords`. The Vitest reporter logged the P04.1 failure. A later `markPanel` test failed with `TypeError: markPanel is not a function` before the function was written. Green: 12 passed; the web tests (43) and typecheck passed; the full suite gave 417 passed in 33 files with one worker. The static build with `WHTH_SERVER_URL` set holds the function origin in `connect-src` and the second privacy note. `node scripts/visual-check.ts` on that build was ok at 390, 768 and 1440 px.
- 4.5: stack `what-haunts-this-house` in us-east-1, deployed with `aws cloudformation package` and `aws cloudformation deploy` (the AWS SAM CLI is not installed on this machine). Function URL: https://lplzbyfhi47ami4wxwnw63hshe0taiwc.lambda-url.us-east-1.on.aws. The budget `what-haunts-this-house-10usd` (10 USD, monthly) sends to the address already on the account's `hackathon-guardrail-10usd` budget, read at deploy time and not written anywhere in the repository.
- 4.5 live tests, with 1300 Perdido St, New Orleans, LA 70112 only, from the machine clock on Dec 3, 2026 (US Eastern):
  - `/api/records`: HTTP 200 in 2.3 s, 5 findings, `Access-Control-Allow-Origin: https://usv240.github.io`.
  - `/api/words`: HTTP 200 in 4.5 s, model text for 5 of 5 findings. A local call with the same request used 773 input and 574 output tokens.
  - `/api/claims` with ZIP 70112 in the body: HTTP 200, "FEMA lists 1,183 flood insurance claims in this ZIP code, in 42 years from 1978 to 2026."
  - A GET gave 405, an unknown path gave 404, and a preflight from https://example.org got no `Access-Control-Allow-Origin`.
  - Twelve more record lookups, each with a new `X-Forwarded-For`, gave 8 times 200 and then 429: the limit keys on the source IP.
  - The log group held 70 JSON lines; none held an address part, a ZIP code, a coordinate or an IP address.
  - In one burst of 10 lookups, the disaster declarations source failed with no HTTP status, and the bundle showed its plain message. A later lookup read it.
  - Headless Edge on https://usv240.github.io/what-haunts-this-house/ after Pages run 47143744393: the second privacy note showed; a lookup of the test address showed 5 marked model lines in the ghost list and 5 in the letter after 6 s, with no failed request.
- CI run 47143744035 on commit 8f68fa4 was green: typecheck, 417 tests in 33 files, the fixture check, the log check (74 entries), both web builds, the visual check and `npm run build:lambda`. Top-level task 4 is closed on that run.
