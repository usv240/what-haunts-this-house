# Spec 05: The full Kiro toolbox. Tasks

Built from requirements.md rev 0.1 and design.md rev 0.1. Run in the CLI as spec 01 tasks.md "Running in the CLI" says: mark a subtask `[-]` before starting it and `[x]` when its Done line holds; run only the test files a subtask touches, with `--no-file-parallelism --maxWorkers=1`; a green ci run closes each top-level task, and its URL goes in the notes.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First task list. |

## Tasks

- [x] 1. Spec
  - [x] 1.1 requirements.md, design.md and this file. Done when committed and pushed.
- [ ] 2. A lower worst case for the function (requirement 3)
  - [ ] 2.1 Red: `packages/records/test/words-caps.test.ts` for 05:3.1 to 3.3 and P05.5; `packages/lambda/test/cost.test.ts` for 05:3.4; the template test for 05:3.5. Green: the caps in words.ts and limits.ts, the words limiter, `packages/lambda/src/cost.ts`, the template's log level.
  - [ ] 2.2 Build, deploy to the existing stack, and check with the test address only. Done when the live words route answers 200 for the test address and 429 for a second request in the same minute.
  - [ ] 2.3 One real check of the deployed stack through the AWS MCP server, from a Kiro run, with its log in `docs/mcp-runs/`.
- [ ] 3. The haunted-records MCP server (requirement 2)
  - [ ] 3.1 Red: `packages/mcp/test/quasi.test.ts` (P05.2), `packages/mcp/test/tools.test.ts` (P05.1, P05.3, P05.4, 05:2.5), `packages/mcp/test/protocol.test.ts` (initialize, tools/list, tools/call, unknown method). Green: `packages/mcp/src/`.
  - [ ] 3.2 `npm run build:mcp` bundles the server into the power; `.kiro/settings/mcp.json` starts it. Done when `kiro-cli mcp status` reports it running.
  - [ ] 3.3 Call its tools from a Kiro run for the test address, and save the call log in `docs/mcp-runs/`.
- [ ] 4. The haunted-records power (requirement 1)
  - [ ] 4.1 `powers/haunted-records/` in the Agent Plugins format. Done when `kiro-cli powers install` accepts it.
  - [ ] 4.2 Use it once from chat to explain the records for 1300 Perdido St, and save the transcript in `docs/agent-runs/`.
  - [ ] 4.3 Try one published power from the catalog, and record what it did or the exact message.
- [ ] 5. Custom agents (requirement 4)
  - [ ] 5.1 Red: `scripts/privacy-sweep.test.ts` for the sweep and its masking. Green: `scripts/privacy-sweep.ts`.
  - [ ] 5.2 `.kiro/agents/privacy-warden.json` with its SessionStart and Stop hooks. Run it; save the report; fix or record each finding.
  - [ ] 5.3 `scripts/house-shots.ts` and `.kiro/agents/house-critic.json`. Run it; save the report; fix or record each finding inside the approval conditions.
- [ ] 6. A second Kiro surface (requirement 5)
  - [ ] 6.1 Try `kiro-cli chat --cloud --repo usv240/what-haunts-this-house --no-interactive` with the judge walkthrough. Save the report or the exact message.
- [ ] 7. Hooks, steering and properties (requirement 6)
  - [ ] 7.1 Hook run summary from the trace, and the PostFileSave and PostTaskExec probes from the CLI V3 engine.
  - [ ] 7.2 Steering modes: new aws-cost, mcp-tools, fixtures and judge-run files, as design section 8 says.
  - [ ] 7.3 A check that every P id in every design.md is named in a test. Red first with a missing id, then green.
- [ ] 8. The write-up (requirement 7)
  - [ ] 8.1 README "How Kiro built this", and the submission write-up outside the repository.

## Notes
