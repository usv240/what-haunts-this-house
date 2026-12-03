# Requirements Document

Spec 04: The headline number and deployment.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, for the Dec 4 shipping scope that the user approved on Dec 3, 2026: the static site on GitHub Pages, the server version built for Amplify Hosting, and the README. |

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
