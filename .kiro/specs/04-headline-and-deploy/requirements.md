# Requirements Document

Spec 04: The headline number and deployment.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, for the Dec 4 shipping scope that the user approved on Dec 3, 2026: the static site on GitHub Pages, the server version built for Amplify Hosting, and the README. |
| 0.2 | 2026-12-04 | Kiro | The user approved, on Dec 4, 2026, deploying the server routes on AWS from the Kiro CLI, with no GitHub link to Amplify. New requirements 6 to 8: the routes as one AWS Lambda function behind a function URL, from an AWS SAM template in the repository; the cost guards; the static site using the function for model text when it answers. Requirement 4 stays as the second way to host the server version. |
| 0.3 | 2026-12-04 | Kiro | Correction: rev 0.2 above, dated 2026-12-04, was written on 2026-12-03 at 10:34 EST, per git log. The commit is 4a92209. The approval it cites was given by the user on Dec 3, 2026, not Dec 4. Rev 0.2 is left as it was written. "The Dec 4 shipping scope" in rev 0.1 means the scope planned for the Dec 4, 2026 submission deadline. |

## Requirements

### Requirement 1: The headline number

**User Story:** as a judge, I want one real number that shows why the house matters.

#### Acceptance Criteria

1. THE headline number SHALL be computed once from the New York inventory, after normalizing `sl_category` with spec 01's normalizer: the number of service lines that are lead, galvanized requiring replacement, or unknown, and how many of each.
2. THE query, the date it ran, the dataset's `rowsUpdatedAt` and the result SHALL be stored in docs/headline.md. The value SHALL NOT be guessed before it is computed.
3. THE query SHALL be a grouped count by `sl_category` and SHALL return no address.
4. THE page SHALL show the headline with its date and a link to the dataset.

### Requirement 2: The static site

#### Acceptance Criteria

1. `.github/workflows/pages.yml` SHALL build the static version and deploy it to GitHub Pages on each push to main.
2. THE live URL SHALL be https://usv240.github.io/what-haunts-this-house/.
3. IF the Pages deployment fails because Pages is not enabled, THEN THE report to the user SHALL say so and name the setting to change.

### Requirement 3: Continuous integration

#### Acceptance Criteria

1. `.github/workflows/ci.yml` SHALL run, on each push and pull request: `npm ci`, `npm run typecheck`, `npm test`, `npm run check:fixtures`, `npm run evidence:verify`, and both web builds.
2. A green CI run SHALL complete each top-level task.

### Requirement 4: The server version on Amplify Hosting

#### Acceptance Criteria

1. THE repository SHALL hold an `amplify.yml` that builds the server version of `packages/web` as a Next.js 15 app with compute.
2. THE README SHALL list the account steps the owner must do to deploy it: connect the repository in the Amplify console, set the app root, add a compute role that may call `bedrock:InvokeModel` on the model in 03:4.2, and set the environment variables.
3. AFTER the first deploy, THE owner SHALL check the client IP header as spec 01 01:17.6 says. Until then, the rate limit falls back to "no-forwarded-for".

### Requirement 5: The README

#### Acceptance Criteria

1. THE README SHALL start with "Judges: try it", the live URL and the one-click samples.
2. THE README SHALL list third-party material and pre-existing work: every dependency with its licence, every data source with its terms, and the brief written before Kiro work.
3. THE README SHALL have a "How Kiro built this" section naming the steering, specs, hooks and the evidence log, with the CLI notes from spec 01 tasks.md.
4. THE README SHALL say which sources the static site reads from the browser and how (docs/sources/verified.md Part 6), and that the model step runs only on the server version.
5. THE licence SHALL stay Apache-2.0 and the .kiro directory SHALL stay in the repository.

### Requirement 6: The server routes on AWS Lambda

**User Story:** as a judge, I want the model step live, without the owner linking GitHub to Amplify.

#### Acceptance Criteria

1. `packages/lambda` SHALL serve `/api/records`, `/api/claims` and `/api/words` from one AWS Lambda function, with the same handlers and the same `server()` state as the Next.js routes. Any other path SHALL get HTTP 404 with a plain message.
2. THE client IP for the rate limits SHALL be the function URL's `requestContext.http.sourceIp`. A visitor's own `X-Forwarded-For` header SHALL be ignored.
3. `infra/template.json` SHALL be an AWS SAM template, in JSON so that tests can read it, that a judge can deploy with the AWS SAM CLI or with `aws cloudformation package` and `aws cloudformation deploy`. The README SHALL give both.
4. THE function role SHALL allow only `bedrock:InvokeModel` on the inference profile of 03:4.2 and on that one foundation model in the regions the profile routes to, plus `logs:CreateLogStream` and `logs:PutLogEvents` on the function's own log group.
5. THE log group SHALL keep its lines for 1 day. Its lines SHALL hold only what data.md allows (H8).
6. THE deploy SHALL be tested with the test address 1300 Perdido St, New Orleans, LA 70112 only.

### Requirement 7: Cost guards for a public endpoint

#### Acceptance Criteria

1. THE function SHALL have a reserved concurrency of 2.
2. THE function SHALL time out after 15 seconds, which is above the 9 second records budget, the 10 second claims budget and the 8 second words budget.
3. EACH model call SHALL ask for at most `MODEL_MAX_TOKENS`, 1000 output tokens.
4. THE function URL SHALL allow CORS from https://usv240.github.io only, for POST with a `content-type` header.
5. AN AWS Budgets alert SHALL be set at 10 US dollars a month, to the account's existing notification address, passed at deploy time and never written in the repository. IF no address is configured, THEN no budget SHALL be made and the report SHALL say so.
6. THE rate limits of 01:17 SHALL apply on the function as on any server instance.

### Requirement 8: The static site uses the function when it answers

#### Acceptance Criteria

1. WHEN the static build is given a function URL in `WHTH_SERVER_URL`, THE page SHALL ask that URL's `/api/words` for model text after the records are shown. The records SHALL still come from the sources, read by the browser.
2. IF the function does not answer within 8 seconds, answers with an error, or sends no usable text, THEN THE page SHALL show the template lines, exactly as without a function URL.
3. THE items sent SHALL carry no address part: the service line record SHALL be sent without `street_address`, `zip_code` and `locality`.
4. EVERY model line SHALL pass the model check of 03:4.3 in the page, whatever the function sent (H5).
5. EACH line a model wrote SHALL be marked on the page as written by a model, in the ghost list, the source panel and the letter on screen. The mark SHALL be left out of the copied and the printed letter.
6. THE privacy note SHALL say that, when the function answers, the page sends it the records of each ghost, without the address.
7. THE static build's Content-Security-Policy SHALL allow `connect-src` to the function URL's origin only when one is given.
