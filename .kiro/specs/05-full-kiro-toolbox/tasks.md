# Spec 05: The full Kiro toolbox. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Run in the CLI as spec 01 tasks.md "Running in the CLI" says: mark a subtask `[-]` before starting it and `[x]` when its Done line holds; run only the test files a subtask touches, with `--no-file-parallelism --maxWorkers=1`; a green ci run closes each top-level task, and its URL goes in the notes.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [x] 1. Spec
  - [x] 1.1 requirements.md, design.md and this file. Done when committed and pushed.
- [x] 2. A lower worst case for the function (requirement 3)
  - [x] 2.1 Red: `packages/records/test/words-caps.test.ts` for 05:3.1 to 3.3 and P05.5; `packages/lambda/test/cost.test.ts` for 05:3.4; the template test for 05:3.5. Green: the caps in words.ts and limits.ts, the words limiter, `packages/lambda/src/cost.ts`, the template's log level.
  - [x] 2.2 Build, deploy to the existing stack, and check with the test address only. Done when the live words route answers 200 for the test address and 429 for a second request in the same minute.
  - [x] 2.3 One real check of the deployed stack through the AWS MCP server, from a Kiro run, with its log in `docs/mcp-runs/`.
- [x] 3. The haunted-records MCP server (requirement 2)
  - [x] 3.1 Red: `packages/mcp/test/quasi.test.ts` (P05.2), `packages/mcp/test/tools.test.ts` (P05.1, P05.3, P05.4, 05:2.5), `packages/mcp/test/protocol.test.ts` (initialize, tools/list, tools/call, unknown method). Green: `packages/mcp/src/`.
  - [x] 3.2 `npm run build:mcp` bundles the server into the power; `.kiro/settings/mcp.json` starts it. Done when `kiro-cli mcp status` reports it running.
  - [x] 3.3 Call its tools from a Kiro run for the test address, and save the call log in `docs/mcp-runs/`.
- [x] 4. The haunted-records power (requirement 1)
  - [x] 4.1 `powers/haunted-records/` in the Agent Plugins format. Done when `kiro-cli powers install` accepts it.
  - [x] 4.2 Use it once from chat to explain the records for 1300 Perdido St, and save the transcript in `docs/agent-runs/`.
  - [x] 4.3 Try one published power from the catalog, and record what it did or the exact message.
- [ ] 5. Custom agents (requirement 4)
  - [x] 5.1 Red: `scripts/privacy-sweep.test.ts` for the sweep and its masking. Green: `scripts/privacy-sweep.ts`.
  - [x] 5.2 `.kiro/agents/privacy-warden.json` with its SessionStart and Stop hooks. Run it; save the report; fix or record each finding.
  - [x] 5.3 `scripts/house-shots.ts` and `.kiro/agents/house-critic.json`. Run it; save the report; fix or record each finding inside the approval conditions.
- [x] 6. A second Kiro surface (requirement 5)
  - [x] 6.1 Try `kiro-cli chat --cloud --repo usv240/what-haunts-this-house --no-interactive` with the judge walkthrough. Save the report or the exact message.
- [ ] 7. Hooks, steering and properties (requirement 6)
  - [x] 7.1 Hook run summary from the trace, and the PostFileSave and PostTaskExec probes from the CLI V3 engine. Write `docs/agent-runs/hook-runs-2026-12-03.md`: a table of each hook in `.kiro/hooks/` and `.kiro/agents/*.json` with its trigger and its run count from `.cache/kiro-hooks/trace.log` (count lines by the `hook=` field; never copy a line), and one sentence each on the PostFileSave probe (fixture-check fired at 17:18:34 UTC on a probe file under fixtures/, from a CLI v3 run) and on this task's own PostTaskExec run.
  - [x] 7.2 Steering modes: new aws-cost, mcp-tools, fixtures and judge-run files, as design section 8 says.
  - [x] 7.3 A check that every P id in every design.md is named in a test. Red first with a missing id, then green.
- [x] 8. The write-up (requirement 7)
  - [x] 8.1 README "How Kiro built this", and the submission write-up outside the repository.

## Notes

### Task 2 (2026-12-03, Kiro CLI 3.8.1, engine v3)

- Before any code, a burst of GET requests against the deployed function (each one a 405 from our code, so one billed invocation) reached 63 invocations a second with 40 parallel connections, 162 with 120 and 144 with 300. The rest were throttled by reserved concurrency (HTTP 429 from Lambda). The rate stopped rising past 120 connections, so the limit is on the function side. `MEASURED_INVOCATIONS_PER_SECOND` is 200.
- Prices: the AWS Price List API through the AWS MCP server (`run_script`, `pricing:GetProducts`): Lambda arm64 0.0000133334 USD per GB-second (tier 1) and 0.20 USD per million requests in us-east-1. Its Bedrock `model` values hold no Claude Haiku 5.5 entry, only "Claude 3 Haiku", so the Haiku price stays the third-party one.
- 2.1 Red: `npx vitest --run --no-file-parallelism --maxWorkers=1` on the four test files gave 4 failed of 13 and one failed suite: `Cannot find module '../src/cost.ts'`, `expected 32768 to be 8192`, `expected 200 to be 429`, `expected { LogGroup: ... } to deeply equal` the new LoggingConfig, and the fullest house test `expected ... to have a length of 40 but got 21`. P05.5 passed at first only because `WORDS_PER_INSTANCE` did not exist yet, so its loop never ran. With the constant added and no limiter, it failed for the right reason: counterexample two `ok` requests at the same time, `expected 0 to be greater than or equal to 60000`. The Vitest reporter logged that failure. Green: 43 passed in the seven touched files (words caps, cost, template, web words caps, letter, handler, server), and `npm run typecheck` passed.
- 2.1 the worst-case hour from `worstHour`: after 0.46 USD (Bedrock 0.18, compute 0.05, requests 0.14, logs 0.07, data out 0.01); before 30.9 USD (Bedrock 30.5). With `WORDS_PER_INSTANCE` at 2 the total would have been about 0.64 USD, so it is 1.
- `scripts/run-record.ts` (with `scripts/run-record.test.ts`) turns a `--output-format stream-json` run into a Markdown run record, with account ids, email addresses, home folder names, keys, IP addresses, Unicode dashes and emoji removed. It was written with its test in one step, as tooling, not Red first.
- 2.2: `npm run build:lambda`, `aws cloudformation package` to the existing SAM bucket and `aws cloudformation deploy` to stack `what-haunts-this-house` in us-east-1, with no parameter override, so the budget address kept its old value and was never read. Live check with 1300 Perdido St only: records 200 in 2.5 s with 5 findings; words 200 in 3.5 s with model text for 5 of 5 (body 1,426 bytes); a second words request at once 429 in 149 ms, "This app has had too many lookups in the last minute. Please try again in 57 seconds."; a 9,000 character line 400; 22 items 400.
- 2.3: `kiro-cli chat --no-interactive --trust-all-tools --trust-workspace --model claude-sonnet-5.5 --output-format stream-json` asked Kiro to check the stack through the AWS MCP server. It made one `run_script` call (Lambda GetFunctionConcurrency, GetFunctionConfiguration, GetFunctionUrlConfig, Logs DescribeLogGroups, STS GetCallerIdentity, Budgets DescribeBudget) and found every value as expected: reserved concurrency 2, timeout 15, memory 512, retention 1 day, LogFormat JSON with SystemLogLevel WARN, CORS https://usv240.github.io only, budget 10 USD. Record: `docs/mcp-runs/aws-mcp-stack-check-2026-12-03.md`.
### Task 2, CI (2026-12-03)

- ci run 47152555856 on 76d6291 failed: `packages/records/test/limits.test.ts` checks that limits.ts exports exactly its named numbers, and `WORDS_PER_INSTANCE` was new. That file was not in the touched set run locally. The test now lists `WORDS_PER_INSTANCE` (05:3.2) and passes.

### Tasks 3 and 4 (2026-12-03, Kiro CLI 3.8.1, engine v3)

- 3.1: the tests and the code were written in one step, so no Red run came first. Each property was then shown to fail with a deliberate break: with the output guard returning its input and the field-word check removed, P05.2 failed (counterexample `["","ZIP 10000 on 1950-01-01",""]`), and P05.4 and 05:2.6 failed. The Vitest reporter logged those failures. With the code restored: 14 passed in `packages/mcp/test`. P05.1 and P05.3 were not broken on purpose; they hold for the summary's shape.
- 3.1: the root type check could not read the web package's JSON and TSX imports that the tools reuse (`rooms.ts`, the samples), so `packages/mcp/tsconfig.json` extends the web one, and `npm run typecheck` runs it as a third step.
- 3.2: `npm run build:mcp` bundles `packages/mcp/src/main.ts` with rolldown into `powers/haunted-records/server/haunted-records-mcp.mjs` (82 kB, no dependency). `npm run check:mcp` fails if the committed bundle is not the build of the source, and CI runs it. `kiro-cli mcp list` shows `haunted-records node` and `kiro-cli mcp status --name haunted-records` shows it enabled, from `.kiro/settings/mcp.json`. A stdio smoke test of the bundle with the test address answered 5 ghosts in 2.8 s and 1,183 claims in 42 years.
- 3.3: a Kiro run called the workspace server five times: three answers and two refusals (an extra `fields: "Locid"` argument, and "census tract GEOID" in a ghost name). Record: `docs/mcp-runs/haunted-records-mcp-2026-12-03.md`. The first attempt with `--require-mcp-startup` stopped with exit 3: `these servers failed to start: power-ghost-check-unghost: Connection closed`, a power from another project on this machine.
- 4.1: `kiro-cli powers install ./powers/haunted-records` printed `Installed power "haunted-records"`. A reinstall while a Kiro session held the server open failed with `EBUSY: resource busy or locked`; it worked 5 seconds later and printed `Updated power "haunted-records"`.
- 4.2: a Kiro run loaded the power's skill and both steering files, then called its tools 9 times. The first `records_for_address` call failed with "The Census address service sent an error. No records were read. Please try again." and the first `claims_count` call timed out; both answered on one retry. The answer named the 5 ghosts, 16 quiet rooms, 39 declarations "for this parish" and 1,183 claims "in this ZIP code", and ended with five questions. Record: `docs/agent-runs/power-haunted-records-2026-12-03.md`. That run found a gap: the tool gave no rating, so the answer said "Very High or Relatively High". `records_for_address` now gives each National Risk Index ghost its rating word and the declarations scope word; the later MCP run in 3.3 shows "The Shutter Puller, Very High".
- 4.3: the published AWS Core power (`aws-core` 1.4.0). `kiro-cli powers install aws-core` failed first with `Failed to extract the aws-core archive (tar exited 2): tar (child): Cannot connect to C: resolve failed` (Git for Windows `tar` first in PATH), and installed with `C:\Windows\System32` first. Its aws-cloudformation skill reviewed `infra/template.json` and found five things; one was fixed with a Red test (05:3.6), one got a README note, one was already handled, and two were recorded with the reason. Record: `docs/agent-runs/power-aws-core-template-review-2026-12-03.md`.
- Tasks 2, 3 and 4 closed on ci run 47156012698 (https://github.com/usv240/what-haunts-this-house/actions/runs/47156012698) at 2c9f52f, with pages run 47156012265 green.

### Task 5 (2026-12-03, Kiro CLI 3.8.1, engine v3)

- 5.1: `scripts/privacy-sweep.ts` reuses the MCP server's detector (`packages/mcp/src/quasi.ts`), with an allow list and a rule per expected kind. Its first run reported 473 findings, nearly all from the fixture check's address matcher reading prose such as "01 row" as an address; addresses now count only when every street word is capitalized and the street is not one of the synthetic ones. The sweep's tests were written with the code; the four `05:4.5` tests for the warden's findings were Red first (6 failed, then green).
- 5.2: `kiro-cli agent validate` accepted `.kiro/agents/privacy-warden.json`, and `kiro-cli agent list` showed it as "Workspace (v3 format)". Its SessionStart hook put the sweep counts in its context, and its Stop hook ran the fixture check and the evidence check (trace lines at 17:02:58 and 17:04:34 UTC). The workspace guard hook also blocked one of its read-only commands that named the evidence log. Report and fixes: `docs/agent-runs/privacy-warden-2026-12-03.md`. After the fixes the sweep reports 0 findings over the repository, the built site and 11,528 log events.
- 5.3: `scripts/house-shots.ts` runs the visual check against the live page and keeps five screenshots; the house-critic SessionStart hook runs it. Scores: haunting 5, polished 6, spooky design that serves the function 8. Fixes 2 and 4 done (CSS and one SVG gradient); 1, 3 and 5 recorded with the reason, as each needs a spec 02 revision. Report: `docs/agent-runs/house-critic-2026-12-03.md`.
### Tasks 6 and 7 (2026-12-03, Kiro CLI 3.8.1, engine v3)

- 6.1: `kiro-cli chat --cloud --repo usv240/what-haunts-this-house --no-interactive` stopped with `Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run.` A cloud session without `--repo` started (Node.js v22.23.4), but its `git clone` of the public repository failed through the Kiro GitHub gateway with `remote: No user principal found for this instance`. The walkthrough did not run, so it found nothing to fix. Kiro Crew was not installed and is not claimed. Record: `docs/agent-runs/cloud-session-2026-12-03.md`.
- 7.1: run by the CLI's own spec task runner (`kiro-cli chat --mode spec --no-interactive`). Its PostTaskExec hook wrote evidence entry 78 `via: hook`, the first task entry from the CLI; the log check reported 78 entries. A PostFileSave probe from a v3 run fired fixture-check. `.kiro/README.md` says the v2 note no longer holds for v3. Record: `docs/agent-runs/hook-runs-2026-12-03.md`.
- 7.2: four new steering files: `aws-cost.md` and `mcp-tools.md` (fileMatch), `fixtures.md` (auto, by description) and `judge-run.md` (manual, also the `/judge-run` command). In a v3 run that read `infra/template.json`, the context held the five always files and `fixtures.md` as a progressively loaded file, and the agent named `aws-cost` among its steering after the read.
- 7.3: `scripts/property-ids.test.ts`. Red: with a probe row `P05.99` added to the design, it failed (`expected 38 to be greater than or equal to 47`): its first parser read only table rows, and specs 01 to 03 name some properties in prose and test-plan rows. The parser then reads every mention, and test names that start with a run of ids (`P02.1: P02.4: ...`). Green: all 47 ids, P01.1 to P05.5, are named in tests.
### Task 8 (2026-12-03)

- 8.1: the README's "How Kiro built this" has one paragraph per feature with its file path and run record, and an "Unexpected uses" paragraph. The submission write-up outside the repository (`../../submission/house.md`, not committed) has the same, five new "Needs confirmation" items, and corrected notes on which hooks fire in the CLI.
- Task 5 closed on ci run 47160430146 (https://github.com/usv240/what-haunts-this-house/actions/runs/47160430146) at e85066d. Tasks 6 and 7 on ci run 47162049274 (https://github.com/usv240/what-haunts-this-house/actions/runs/47162049274) at 879239a. Task 8 on ci run 47162394148 (https://github.com/usv240/what-haunts-this-house/actions/runs/47162394148) at 3ef4ae2, with pages run 47162394829 green.
