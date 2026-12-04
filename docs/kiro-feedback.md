# Kiro friction log

Every entry below happened in this project and is recorded in a run record in this repository. Version: Kiro CLI 3.8.1 (engine v3) unless the entry says otherwise, on Windows 11 with PowerShell. Nothing here has been sent to the Kiro team; the owner decides whether to send it.

Severity: High blocks a feature, Medium needs a workaround, Low costs minutes.

| # | Area | Severity | What happened | Suggested fix |
|---|---|---|---|---|
| 1 | Hooks in the CLI | Medium | A PostTaskExec hook fires only when the task runs through the spec task runner. | Fire PostTaskExec for a task marked done in any session, or say in the hook docs which runner fires it. |
| 2 | Cloud sandbox network | High | The sandbox reported network mode "allow all", and its proxy answered HTTP 403 for every outbound call. | Make the reported mode match the proxy, or name the allow list in the session banner. |
| 3 | Cloud sandbox clone | High | `git clone` of a public repository through the Kiro GitHub gateway failed. | Allow anonymous clones of public repositories, or say that a source provider is required before the session starts. |
| 4 | `--cloud --repo` | Low | `--repo` needs a connected source provider. The message is clear. | Offer a link that connects the provider and then resumes the same command. |
| 5 | `--require-mcp-startup` | Medium | The flag failed because a power from another project on the same machine did not start. | Scope the check to the servers the current workspace enables, or list the failing server's source. |
| 6 | `powers install` on Windows | Medium | Installing a published power failed when Git for Windows `tar` came first in PATH. | Call `%SystemRoot%\System32\tar.exe` on Windows, or extract the archive in process. |
| 7 | `powers install` while in use | Low | A reinstall while a session held the power's MCP server open failed with a busy file. | Stop the power's MCP server before replacing its files, or retry with a short wait. |
| 8 | Agent hooks and workspace hooks | Low | The workspace PreToolUse guard also ran for a read-only custom agent's shell command that only named the evidence log. | Let a custom agent's config say which workspace hooks apply to it. |

## Steps and exact messages

### 1. PostTaskExec in the CLI

- Steps: in a workspace with a PostTaskExec hook in `.kiro/hooks/`, mark a task `[x]` in a normal `kiro-cli chat` session. No hook runs. Then run `kiro-cli chat --mode spec --no-interactive` on the same kind of task.
- Result: the spec runner fired the hook at 17:21:01 UTC on Dec 3, 2026 and wrote evidence entry 78, `via: hook`. Sessions without `--mode spec` wrote no task entry.
- Record: `docs/agent-runs/hook-runs-2026-12-03.md`. This project runs the hook's script by hand in those sessions, and the task notes say so.

### 2. Cloud sandbox: "allow all" and HTTP 403

- Steps: `kiro-cli chat --cloud --repo usv240/what-haunts-this-house`, then open the live site, the function URL and run `npm ci`.
- Messages: `curl: (7) CONNECT tunnel failed, response 403` with `X-Squid-Error: ERR_ACCESS_DENIED 0`; `Error: Failed to fetch URL: HTTP 403: Forbidden`; `npm error code E403` / `npm error 403 403 Forbidden - GET https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz`.
- Record: `docs/agent-runs/cloud-judge-what-haunts-this-house-2026-12-03.md`. The session still ran the offline checks and listed ten fixes, all made in spec 06 task 9.

### 3. Cloud sandbox clone

- Steps: `kiro-cli chat --cloud --no-interactive` without `--repo`, then ask it to clone the public repository.
- Message: `remote: No user principal found for this instance`. A raw README fetch from raw.githubusercontent.com returned HTTP 403.
- Record: `docs/agent-runs/cloud-session-2026-12-03.md`.

### 4. `--cloud --repo` without a source provider

- Message: `Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run.`
- Record: `docs/agent-runs/cloud-session-2026-12-03.md`.

### 5. `--require-mcp-startup`

- Steps: `kiro-cli chat --no-interactive --require-mcp-startup` in this workspace, with the `ghost-check` power from another project installed for the user.
- Message: exit code 3, `these servers failed to start: power-ghost-check-unghost: Connection closed`.
- Record: spec 05 task 3.3 notes, `.kiro/specs/05-full-kiro-toolbox/tasks.md`.

### 6. `powers install aws-core` on Windows

- Message: `Failed to extract the aws-core archive (tar exited 2): tar (child): Cannot connect to C: resolve failed`. It installed once `C:\Windows\System32` was first in PATH.
- Record: spec 05 task 4.3 notes and `docs/agent-runs/power-aws-core-template-review-2026-12-03.md`.

### 7. `powers install` while the server runs

- Message: `EBUSY: resource busy or locked`. Five seconds later the same command printed `Updated power "haunted-records"`.
- Record: spec 05 task 4.1 notes.

### 8. Workspace hooks inside a custom agent

- Steps: run `.kiro/agents/privacy-warden.json`, a read-only agent, in this workspace.
- Result: the workspace guard hook blocked one of its read-only shell commands that named `.kiro/EVIDENCE.md`.
- Record: spec 05 task 5.2 notes and `docs/agent-runs/privacy-warden-2026-12-03.md`.

## What worked well

- Specs with numbered properties: `scripts/property-ids.test.ts` checks that all 55 are named in tests.
- Steering inclusion modes: a v3 run loaded the always files, an auto file by description and a fileMatch file after the matching read (spec 05 task 7.2).
- Agent Plugins powers: `kiro-cli powers install ./powers/haunted-records` installed a skill, steering and an MCP server in one step.
