# Architecture, versions and privacy

Moved from the README on Dec 4, 2026, unchanged. The short version is in the README's Architecture section.

## What runs live today, what is a labelled example, what comes next

| Part | Today | Labelled example | Next |
|---|---|---|---|
| Nine public record sources | Live, read from your browser with no key, for any US address | The two sample buttons replay recorded replies | More water systems with a service line layer |
| Address-level service line | Live in New York State, from the state inventory | "16 Example Ave, New York (edited)": the row is edited to point to no real home | Other states as they publish inventories |
| Counts within 250 meters | Live in seven water systems (Philadelphia, San Antonio, Dallas, Denver, Detroit, DC Water, Pittsburgh) | | More systems |
| Voice lines | Live from Claude Haiku 5.5 on Amazon Bedrock, through one guarded Lambda function, each marked "Written by a model." | | |
| The letter and the water system request | Live templates built from the records, copy or print | | |
| Field study | 50 public buildings, measured Dec 4, 2026 | | A national sample, and testers on real home searches |

## Safety, law and privacy

- This page reads public records. It is general information, not legal, medical, insurance or engineering advice. EPA advises testing every home for radon, and a water test is the way to learn what is in the water.
- The flood insurance line follows the National Flood Insurance Act of 1968 and the Flood Disaster Protection Act of 1973 (42 U.S.C. 4012a): the page states that a federally backed mortgage in a special flood hazard area requires flood insurance, and states it exactly when FEMA's record marks the point as one (honesty rule H7).
- Service line wording follows EPA's Lead and Copper Rule Improvements (89 FR 86418): a line whose material is unknown is "not yet identified", never lead and never non-lead (rule H2).
- The Census Bureau API terms ask users not to use the data to identify any person or household. The page and the field study publish no address or match.
- What is never stored: no account, no cookie, nothing in the URL, no analytics, no log on the static site. The page keeps one browser value, `whth-theme`. The server version logs the source name, result kind, HTTP status, duration, tract and county code, for 1 day. A read-only Kiro agent, the privacy warden, sweeps the repository, the built site and the function logs (`docs/agent-runs/privacy-warden-2026-12-03.md`).

## Use this in your own AWS project

Two parts of this repository are built to reuse.

**The guarded Lambda function template.** `infra/template.json` is one AWS SAM template for a public function URL that calls Amazon Bedrock at a bounded cost: a least-privilege role (`bedrock:InvokeModel` on one inference profile and its model through that profile, and writes to its own log group), reserved concurrency 2, a salted-hash per-IP rate limit and request caps in code (`packages/records/src/limits.ts`), CORS to one origin (`https://usv240.github.io`, POST only), JSON logs with a system level of WARN and 1-day retention, and a 10 US dollar budget alert. To use it: copy the template, change the origin in `FunctionUrlConfig.Cors`, set the `ModelProfileId`, `FoundationModelId` and `AlertEmail` parameters, then run `aws cloudformation package` and `aws cloudformation deploy`. The full steps and the worst-case hour (0.46 USD, from `packages/lambda/src/cost.ts`) are in [docs/server-version.md](server-version.md).

**The haunted-records Kiro power.** `kiro-cli powers install ./powers/haunted-records` adds a skill, two steering files and a count-only MCP server with three tools (`records_for_address`, `claims_count`, `explain_ghost`). Every answer passes a guard that refuses an address, a ZIP code with a date, coordinates or a tract id. Copy the guard (`packages/mcp/src/quasi.ts`) into any MCP server that handles home records.

## Two versions of the same page

| | Static site (live link above) | Server version |
|---|---|---|
| Host | GitHub Pages, built by `.github/workflows/pages.yml` | One AWS Lambda function behind a function URL, from `infra/template.json`. `amplify.yml` is a second way to host it, on Amplify Hosting. |
| Who calls the sources | Your browser, directly. No proxy. | Our route handlers (`/api/records`, `/api/claims`) |
| Ghost lines | Templates. Each ghost may also say one voice line from the server version's `/api/words` when it answers | Templates. Each ghost may also say one voice line from Claude Haiku 5.5 on Amazon Bedrock (`/api/words`) when it passes the voice check |
| Cache | Page memory, 24 hours, at most 500 entries, the oldest out first | Server memory, same rules |
| Rate limits | None of ours | 10 lookups per client and 120 per instance per 60 second window |

The cache rules are in `.kiro/steering/data.md` ("Cache") and in code: `CACHE_TTL_MS` (24 hours) and `CACHE_MAX_ENTRIES` (500) in `packages/records/src/limits.ts`, used by `packages/records/src/cache.ts`, which keys each entry by a SHA-256 hash, never by the address. The rate limits are `RECORDS_PER_CLIENT`, `RECORDS_PER_INSTANCE` and `WINDOW_SECONDS` in the same `limits.ts`.

### Which sources answer a browser

Checked on Dec 3, 2026 (docs/sources/verified.md Parts 6 and 7). All nine are read by the static site:

| Source | From the browser |
|---|---|
| Census geocoder | Yes, by JSONP (`format=jsonp`). It sends no CORS header, so the page loads its reply as a script with a one-time callback name and accepts only an object. |
| FEMA National Flood Hazard Layer, layer 28 | Yes, CORS |
| FEMA National Risk Index, census tracts | Yes, CORS |
| OpenFEMA disaster declarations v2 | Yes, CORS |
| New York State lead service line inventory | Yes, CORS |
| EPA community water system boundaries | Yes, CORS |
| EPA radon zones | Yes, CORS |
| OpenFEMA NFIP redacted claims v3 | Yes, CORS |
| Service line layers of the seven covered water systems (counts only) | Yes, CORS (Part 7) |

The model step runs on the server, because it needs AWS credentials. The static site asks the server version's `/api/words` for it.

Privacy: on the static site your browser sends the query to each source, so each source sees the address or point it is asked about and your network address. When the server version answers, the page also sends it the records behind each ghost, without the address: the service line record goes without `street_address`, `zip_code` and `locality`. The page says so in "What this page reads and keeps" under the address field. The page sets no cookie, keeps nothing in the URL, writes no log and loads no analytics. It stores one value in the browser: the key `whth-theme`, holding "night" or "light" for the theme. The server version logs the source name, result kind, HTTP status, duration, tract and county code, and keeps its log for 1 day.

## Server version

**Function URL:** https://lplzbyfhi47ami4wxwnw63hshe0taiwc.lambda-url.us-east-1.on.aws

What it adds to the static site:

- Each ghost can say one line in its own voice, written by Claude Haiku 5.5 on Amazon Bedrock, beside its record line. The function and then the page check every voice line (`packages/records/src/voice-check.ts`): no digit or number word, no word that honesty rules H1 and H4 ban, no hazard but the ghost's own, and at most 90 characters. A line that fails is dropped, and the ghost stays silent. Each voice line is marked "Written by a model." right after it, in the ghost list and the source panel. The record lines and the letter, on screen, copied or printed, are always the templates.
- If the function is down, slow (8 seconds) or refuses, the ghosts stay silent and nothing else on the page changes. The records always come from your browser, so the static site works without the function.
- The same records and claims routes as the Next.js server version, with the rate limits.

The cost guards (reserved concurrency 2, a 1,000 token cap per model call, one model call per instance per minute, 1-day logs, a 10 US dollar budget alert), the worst-case hour worked out by `packages/lambda/src/cost.ts`, where each price comes from, and how to redeploy it are in [docs/server-version.md](server-version.md).

