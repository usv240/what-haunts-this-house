# .kiro

This folder holds the steering rules, the four specs, the hooks and the evidence log for What Haunts This House.

## Why the Kiro CLI tasks have no task entry in EVIDENCE.md

Written on Dec 3, 2026, from the Kiro CLI, in a second CLI run.

The evidence log has two writers, and both are in scripts/evidence.ts and scripts/lib/evidence-log.ts:

- `via: hook`: the PostTaskExec hook (hooks/evidence-task-log.json) runs `node scripts/evidence.ts task` when the IDE task runner finishes a spec task.
- `via: reporter`: the Vitest reporter adds an entry for each failed property test.

No other path writes the log. The code allows only these two `via` values.

The Kiro CLI has no task runner, so the PostTaskExec hook never fires there. The guard hook (hooks/guard-evidence-log.json, scripts/guard-evidence.ts) blocks any agent shell command that runs the append command, by design: "Only the hook may append". In that run the CLI was asked to add the missing task entries through a sanctioned path. None exists:

- Running the hook's command from the CLI is the call the guard blocks.
- Getting around the guard, for example by splitting the command or by calling `appendEntry` from a one-off script, would weaken it.
- Either way the entry would say `via: hook`, which would be untrue for an entry written after the fact.

So no entries were added, the guard is unchanged, and the log was not edited. `npm run evidence:verify` reported 71 entries, with the chain intact, on Dec 3, 2026, after this run.

## Update, Dec 3, 2026, spec 05

The Kiro CLI 3.8.1 v3 engine has a spec task runner (`kiro-cli chat --mode spec`). Run that way, spec 05 task 7.1 fired the PostTaskExec hook, which wrote evidence entry 78 `via: hook`. The earlier CLI runs used the v2 engine, which has none. See docs/agent-runs/hook-runs-2026-12-03.md. The guard is unchanged.

## Tasks finished without a task entry

The log holds task entries for spec 01 tasks 2.1 to 2.4, 3.1 to 3.5 and 4.1 to 4.3, all from the IDE (entries 1 to 6, 15, 18, 20, 22, 24 and 26 to 29). The tasks below were finished without one. The commits and the CI runs are the record for them.

| Spec | Tasks | Where | Commits |
|---|---|---|---|
| 01 address to records | 1.1 to 1.4 | IDE, Nov 20, before the first task entry | 1ef7ede |
| 01 address to records | 4.4 | Kiro CLI, Dec 3 | 8b841fa |
| 01 address to records | 5.1 to 16.3 | Kiro CLI, Dec 3 | f1b4926, 3fe4c6c, 7a1e106, c8c73e6 |
| 02 ghost house | 1.1 to 4.1 | Kiro CLI, Dec 3 | 840184d, 7a1e106 |
| 02 ghost house | 5.1, 5.2 | Kiro CLI, Dec 3, second run | the commit that adds this file |
| 02 ghost house | 6.1, 6.2 | Kiro CLI, Dec 3, third run | the commit that adds task 6 |
| 03 the letter | 1.1 to 4.1 | Kiro CLI, Dec 3 | f1b4926, 840184d |
| 04 headline and deploy | 1.1, 2.1, 3.1, 4.1, 5.1 | Kiro CLI, Dec 3 | 86c2a79, 840184d, d83e54d |
| 04 headline and deploy | 4.2 to 4.5 | Kiro CLI, the server version run approved on Dec 4 | be69fbb, 5463f15, 8f68fa4, and the commit that closes task 4 |

Failed property tests in those tasks were still logged by the reporter (entries 66 to 70 on Dec 3, entry 71, for P02.6, in the second run, and the P02.7 and P02.8 entries in the third run). Each spec's tasks.md holds the notes for its CLI tasks.

To log a task the sanctioned way, finish it from the task runner in the Kiro IDE.
