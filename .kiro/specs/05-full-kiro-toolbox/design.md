# Spec 05: The full Kiro toolbox. Design

Built from requirements.md rev 0.1.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First version. |

## 1. What this Kiro supports

Read on Dec 3, 2026, before any design, from the CLI's own help and the Kiro docs.

| Item | Value |
|---|---|
| Kiro CLI | 3.8.1 (`kiro-cli --version`), agent engine v3 in this session |
| Subcommands | `agent` (list, create, validate, upgrade), `chat`, `mcp` (add, list, status), `powers` (install by catalog name or local path, uninstall), `crew`, `login`, `whoami` |
| `chat` flags used | `--agent`, `--no-interactive`, `--trust-all-tools`, `--trust-tools`, `--trust-workspace`, `--model`, `--output-format stream-json`, `--cloud`, `--repo`, `--require-mcp-startup` |
| Models | `kiro-cli chat --list-models`: claude-opus-5.5, claude-sonnet-5.5, claude-haiku-5.5 and others |

Docs read:

- Powers: https://kiro.dev/docs/powers/, https://kiro.dev/docs/powers/create/ (updated Nov 29, 2026), https://kiro.dev/docs/powers/installation/. The current format is the Agent Plugins format: `plugin.json`, `mcp.json`, `skills/<name>/SKILL.md`, and `dev.kiro/INSTRUCTIONS.md` with `dev.kiro/steering/`. The docs call `dev.kiro/INSTRUCTIONS.md` "the Agent Plugins equivalent of the body of a legacy POWER.md file". The task asked for POWER.md with frontmatter; the docs format wins, and INSTRUCTIONS.md holds what POWER.md would have.
- Custom agents: https://kiro.dev/docs/custom-agents/configuration-reference/. JSON or Markdown. `tools` takes selectors (read, write, shell, web, @server); `permissions.rules` takes capabilities (fs_read, fs_write, shell, mcp) with allow, ask or deny. Inline `hooks` use the array form with PascalCase triggers; the CLI 2.x names (agentSpawn, userPromptSubmit, preToolUse, postToolUse, stop) are accepted as aliases.
- Hooks: https://kiro.dev/docs/hooks/ and https://kiro.dev/docs/hooks/types/. CLI V3 runs Prompt Submit, Agent Stop (`Stop`), Session Start, Pre and Post Tool Use, File Create, File Save, File Delete, and Pre and Post Task Execution. This corrects the Dec 3 note that the CLI never fires PostFileSave or PostTaskExec: those notes came from a v2 engine run.
- Steering: https://kiro.dev/docs/steering/. Modes: always, fileMatch, manual (also a slash command) and auto (matched by description). `#[[file:...]]` links a live file.
- Cloud sessions: https://kiro.dev/docs/cloud-sessions/. `chat --cloud` runs in a sandbox that starts empty or with `--repo`; this folder's `.kiro/` and local MCP servers are not uploaded.
- Kiro Crew: https://kiro.dev/docs/crew/. A local gateway with a web dashboard, installed by `kiro-cli crew`.
- MCP: the `mcpServers` block in the custom agents reference, and `.kiro/settings/mcp.json` for the workspace.

## 2. Layout

```
powers/haunted-records/            the power (requirement 1)
  plugin.json
  mcp.json                         starts server/haunted-records-mcp.mjs
  server/haunted-records-mcp.mjs   built by npm run build:mcp, committed
  dev.kiro/INSTRUCTIONS.md
  dev.kiro/steering/records-without-the-home.md
  dev.kiro/steering/ghost-lines.md
  skills/explain-house-records/SKILL.md
packages/mcp/                      the MCP server (requirement 2)
  src/quasi.ts                     the quasi-identifier detector, shared with the sweep
  src/tools.ts                     the three tools, pure, the records service passed in
  src/protocol.ts                  JSON-RPC 2.0 over stdio, MCP 2025-06-18
  src/main.ts                      the entry: real records service, stdin and stdout
  build.ts                         bundles main.ts into the power
  test/*.test.ts
scripts/privacy-sweep.ts           the warden's sweep (requirement 4)
scripts/house-shots.ts             the critic's screenshots (requirement 4)
packages/lambda/src/cost.ts        the worst-case hour (requirement 3)
.kiro/agents/privacy-warden.json
.kiro/agents/house-critic.json
.kiro/settings/mcp.json            the workspace MCP server
docs/agent-runs/, docs/mcp-runs/   run records
```

## 3. The quasi-identifier detector

`findQuasi(text, { allow })` returns a list of `{ kind, index, length }`, never the matched text. Kinds:

| Kind | Pattern |
|---|---|
| address | `findAddresses` from scripts/lib/address.ts, so the fixture check and the sweep agree |
| zip-date | a 5-digit ZIP code within 40 characters of a date (YYYY-MM-DD, MM/DD/YYYY or YYYY-MM) |
| coordinates | two decimals with at least 4 fraction digits, within 30 characters, that fit a latitude and a longitude |
| tract | an 11-digit number |
| ip | an IPv4 address with every part 0 to 255 |
| locid | the word `Locid`, any case |
| key | an AWS access key id (AKIA or ASIA and 16 more), a private key header, a GitHub token (`ghp_`, `github_pat_`) |
| email | an email address |

The MCP output guard uses it with no allow list. The sweep uses an allow list: the test address, the placeholder street EXAMPLE, the Perdido point and tract, and the files that must name a pattern to test it.

A masked form, `mask(text, hit)`, gives the kind, the line, the column and the length. The sweep prints only that, so a report never holds a value it found.

## 4. The MCP server

Protocol: JSON-RPC 2.0, one JSON object per line on stdin and stdout, MCP protocol version `2025-06-18`. Methods: `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`. Any other method gets error -32601. No new dependency: the protocol is about 100 lines, and a library would add a supply chain for three tools.

Tools, each with `inputSchema` that has `additionalProperties: false`:

| Tool | Input | Answer |
|---|---|---|
| `records_for_address` | `address` (string, at most 200 characters) | `{ ghosts: [{ name, kind, source, scope }], quietRooms, disasterDeclarations, floodInsuranceStatement, sources: [{ source, result }], note }` |
| `claims_count` | `zip5` (5 digits) | `{ claims, yearsWithClaims, scope: "in this ZIP code" }` |
| `explain_ghost` | `ghost` (a ghost name or a hazard code) | `{ name, record, ratingRule, scope, room, link }` |

Order of checks on `tools/call`: the tool name; the argument names against the schema (an extra key is refused); the argument values (a value that names a quasi-identifier field, such as `Locid` or `tract`, is refused); the call; the output guard. A refusal is a tool result with `isError: true` and one plain sentence, for example "This tool answers with counts only. It does not return a tract id, a ZIP code with a date, coordinates or a Locid."

The answer carries no date at all, so the version dates of the sources stay in the app's source panels. The ghost names come from `packages/web/src/rooms.ts`, so the tool and the page never disagree.

`main.ts` builds the records service with `fetchHttpClient` and a silent logger. It writes nothing to disk. The service's memory cache is the only place an address sits, and it ends with the process.

## 5. The power

`plugin.json` keywords: flood zone, radon, lead service line, National Risk Index, FEMA, EPA, NFIP, census tract, quasi-identifier, home buyer, public records, ghost.

`mcp.json` runs `node ./server/haunted-records-mcp.mjs` from the power folder. The bundle holds the records service, the tools and the guard, so the power needs Node.js 22 or later and nothing else. CI rebuilds it and fails if the committed file differs.

The steering in `dev.kiro/steering/` links the app's own rules with `#[[file:...]]` only where the power is used inside this repository; the text a builder gets elsewhere is self-contained.

## 6. The worst-case hour (requirement 3)

The function can be called by anyone. Its spend per hour has five parts. Reserved concurrency 2 means at most two instances run.

| Part | Bound | Before | After |
|---|---|---|---|
| Bedrock calls | before: about 2 calls a second (two instances, at least 1 second per model call); after: `WORDS_PER_INSTANCE` 2 per minute per instance, so 240 an hour | about 7,200 calls | 240 calls |
| Bedrock input tokens per call | at most one token per byte of the prompt: system prompt plus `MAX_WORDS_BYTES` | 32,768 plus the prompt | 8,192 plus the prompt |
| Bedrock output tokens per call | `MODEL_MAX_TOKENS` | 1,000 | 1,000 |
| Lambda compute | 2 instances, 3,600 seconds, 0.5 GB, 0.0000133334 USD per GB-second (arm64) | 0.048 USD | 0.048 USD |
| Lambda requests | measured: a burst from 120 and then 300 parallel connections on Dec 3 reached 162 and 144 invocations a second, the rest throttled, so the function side is the limit. Use 200 a second, 720,000 an hour, at 0.20 USD per million | 0.144 USD | 0.144 USD |
| Logs | before: three platform lines per invocation, about 400 bytes; after: `SystemLogLevel` WARN drops them, and only a refused POST writes one line, about 200 bytes, at 0.50 USD per GB | 0.144 USD | 0.072 USD |

Prices: Lambda arm64 compute and requests from the AWS Price List API for us-east-1, read through the AWS MCP server on Dec 3, 2026 (`AWSLambda`, usage types `Lambda-GB-Second-ARM` tier 1 and `Request-ARM`). Claude Haiku 5.5 on the US inference profile, 0.11 and 0.55 USD per million input and output tokens, from third-party listings: the Price List API has no Haiku 5.5 entry (its `model` values hold only "Claude 3 Haiku"). The write-up lists that price as needing confirmation. CloudWatch Logs ingestion at 0.50 USD per GB, from the AWS pricing page.

After: Bedrock 240 x (9,300 x 0.11 + 1,000 x 0.55) / 1,000,000 = about 0.38 USD; total about 0.64 USD. That is under 1 USD but not well under. So `WORDS_PER_INSTANCE` is 1, not 2: 120 calls, Bedrock about 0.18 USD, data out about 0.01 USD, total about 0.46 USD an hour. Before: about 7,200 x 0.0042 = 30.5 USD an hour from Bedrock alone, 30.9 USD in all.

`packages/lambda/src/cost.ts` computes this from the named constants and from `infra/template.json`, and a test fails if the total reaches 0.50 USD. The page cost of the change: a second words request on one instance within a minute gets 429, and the page keeps its template lines (04:8.2).

Assumption, written in the README: an attacker cannot make Lambda start a third instance (reserved concurrency) or replace an instance at will. A replaced instance starts with a fresh limiter, so the bound holds per instance lifetime.

## 7. The agents

Both are JSON, in the CLI V3 format.

privacy-warden:

- `tools`: `read`, `shell`. No `write`.
- `permissions.rules`: shell allow `node scripts/privacy-sweep.ts*`, `git ls-files*`, `git grep*`, `git log*`, `npm run check:fixtures`, `npm run evidence:verify`, `aws logs filter-log-events*`; fs_write deny `**`; shell deny anything that writes (`git commit*`, `git push*`, `rm *`, `Remove-Item*`, `del *`).
- Hooks: `SessionStart` prints the sweep's summary into the context (real work: the agent starts with the counts); `Stop` runs `node scripts/privacy-sweep.ts --stop-hook`, which runs `check:fixtures` and `evidence:verify` and writes one line to `.cache/kiro-hooks/trace.log`.
- Prompt: sweep the tracked files, `packages/web/out` and the function's log events from the last 24 hours, and write the report as the final answer. The report is saved by the caller into `docs/agent-runs/privacy-warden-<date>.md`.

house-critic:

- `tools`: `read`, `shell`, `web`. No `write`.
- `permissions.rules`: shell allow `node scripts/house-shots.ts*`.
- Hook: `SessionStart` runs `node scripts/house-shots.ts`, which opens the live page in headless Chrome or Edge at 390 and 1440 px, light and night, after the Perdido sample, and saves four PNG files in `.cache/house-shots/`. The agent reads them as images.
- Prompt: the Costume Contest brief, word for word, and a 1 to 10 score for each of: haunting, polished, spooky design that serves the function; then the top five fixes, each with the file to change.

Fixes from either agent are made only inside the approval conditions: no verdict, score, reason text or legal wording change, the byte budgets kept, axe at zero.

## 8. Hooks, steering and properties

Hooks: every hook in `.kiro/hooks/` already has runs in `.cache/kiro-hooks/trace.log` (gitignored): guard-evidence-log 1,106 runs, evidence-task-log 15, fixture-check 13. The trace holds only times, hook names and input key names. A summary goes into `docs/agent-runs/hook-runs-2026-12-03.md`. This run probes, from the CLI V3 engine, whether a file write under `fixtures/` fires PostFileSave, and whether a spec task run fires PostTaskExec, and records what happened.

Steering modes:

| File | Mode | Why |
|---|---|---|
| product, copy, honesty, data, testing | always | they govern every line of text, every source call and every task |
| design | fileMatch on tsx, jsx, css, scss and svg | only the page code needs it |
| aws-cost (new) | fileMatch on infra/**, packages/lambda/** and the words and limits modules | the cost rules matter only when that code changes |
| mcp-tools (new) | fileMatch on packages/mcp/** and powers/** | the quasi-identifier rules for tool answers |
| fixtures (new) | auto, by description | loads when someone asks to record or edit a fixture |
| judge-run (new) | manual, so it is also the /judge-run command | the "Judges: try it" walkthrough, used for the cloud session and by hand |

Properties: every P id in specs 01 to 04 is named in a test (42 ids). This spec adds P05.1 to P05.5.

## 9. Correctness properties

| Id | Property | Covers |
|---|---|---|
| P05.1 | For any bundle, the `records_for_address` answer holds none of the place's matched address, house part, ZIP code, tract, county FIPS code or coordinates, and no date. | 05:2.3, 05:2.7 |
| P05.2 | For any text that holds a ZIP code next to a date, an 11-digit number, a coordinate pair, an IPv4 address or the word Locid, the output guard refuses it; for any text built only from ghost names, scope words and counts, it passes unchanged. | 05:2.7 |
| P05.3 | For any claims fact, the `claims_count` answer is exactly `{ claims, yearsWithClaims, scope }`, and holds no year and no ZIP code. | 05:2.4 |
| P05.4 | For any arguments with a key outside the schema, or a value naming a quasi-identifier field, the server refuses and calls no source. | 05:2.6 |
| P05.5 | For any sequence of words requests at any times, the model is called at most `WORDS_PER_INSTANCE` times in any fixed window, and never for a body over `MAX_WORDS_BYTES` or with more than `MAX_WORDS_ITEMS` items. | 05:3.1, 05:3.2 |
