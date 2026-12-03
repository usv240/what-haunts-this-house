# Kiro cloud session: fresh clone and the judge walkthrough (blocked at the clone)

Date: 2026-12-03. Engine: v3. Run status: success, end_turn.

Written by scripts/run-record.ts from the run's own `--output-format stream-json` events. Account ids, email addresses, home folder names, keys and IP addresses are removed. Long tool outputs are cut at 2,500 characters.

## Command

```
kiro-cli chat --cloud --no-interactive --model claude-sonnet-5.5 --output-format stream-json PROMPT
```

## Prompt

Run: git clone https://github.com/usv240/what-haunts-this-house.git and cd into it. That is a fresh clone of a public repository. Follow only the section of README.md headed 'Judges: try it', plus the 'Run it locally' commands npm ci, npm run typecheck, npm test and npm run build:pages. You cannot click in a browser, so for each step say what you could check from the sandbox (for example fetching the live URL and confirming the sample buttons and the function URL are in the built page), and what you could not. Report every step that failed or was unclear, with the exact command and error, and the Node.js version. Do not change, commit or push anything. Keep the report under 500 words, plain English, no emojis.

## Tool calls (5)

### 1. Fetching your learnings

Status: completed

Input:

```json
{
  "toolName": "get_learnings_for_prompt",
  "repositories": [],
  "limit": 50
}
```

Output:

```
{"items":[{"type":"text","text":"[]"}]}
```

### 2. Fetching steering files

Status: completed

Input:

```json
{
  "toolName": "get_steering_files"
}
```

Output:

```
{"items":[{"type":"text","text":""}]}
```

### 3. Clone repository and check Node version

Status: failed

Input:

```json
{
  "command": "git clone https://github.com/usv240/what-haunts-this-house.git 2>&1; cd what-haunts-this-house && node -v && npm -v && ls",
  "description": "Clone repository and check Node version",
  "cwd": "/projects/sandbox",
  "run_in_background": false
}
```

Output:

```
Output:
Cloning into 'what-haunts-this-house'...
remote: No user principal found for this instance
fatal: repository 'https://us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/usv240/what-haunts-this-house.git/' not found
/bin/bash: line 1: cd: what-haunts-this-house: No such file or directory


Exit Code: 1

This command failed while running with the OS sandbox enabled. Sandbox restrictions may have contributed; the exact cause could not be determined.
```

### 4. Check Node version and retry clone

Status: completed

Input:

```json
{
  "command": "node -v; npm -v; git clone https://github.com/usv240/what-haunts-this-house.git 2>&1 | tail -3; gh api repos/usv240/what-haunts-this-house --jq '.full_name,.private,.default_branch' 2>&1 | tail -3",
  "description": "Check Node version and retry clone",
  "cwd": "/projects/sandbox",
  "run_in_background": false
}
```

Output:

```
Output:
v22.23.4
11.4.2
Cloning into 'what-haunts-this-house'...
remote: No user principal found for this instance
fatal: repository 'https://us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/usv240/what-haunts-this-house.git/' not found
{"message":"No user principal found for this instance"}gh: No user principal found for this instance (HTTP 404)


Exit Code: 0
```

### 5. Fetch URL

Status: failed

Input:

```json
{
  "url": "https://raw.githubusercontent.com/usv240/what-haunts-this-house/HEAD/README.md",
  "mode": "full"
}
```

Output:

```
Error: Failed to fetch URL: HTTP 403: Forbidden
```

## Final answer

I couldn't do any of the steps. The clone failed, so everything after it was blocked.

**Environment**
- Node.js v22.23.4, npm 11.4.2.

**Step 1: `git clone https://github.com/usv240/what-haunts-this-house.git`**
- Failed, and I got the same result on a second try:
  ```
  Cloning into 'what-haunts-this-house'...
  remote: No user principal found for this instance
  fatal: repository 'https://us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/usv240/what-haunts-this-house.git/' not found
  ```
- The sandbox rewrites GitHub URLs to an internal gateway, and the gateway rejected the request. The error message doesn't mention the repository itself.
- I also ran `gh api repos/usv240/what-haunts-this-house`. It returned `gh: No user principal found for this instance (HTTP 404)`.
- I tried fetching `https://raw.githubusercontent.com/usv240/what-haunts-this-house/HEAD/README.md` as a read-only check. It returned HTTP 403.
- I can't tell from here whether the repository is fine. The failure looks like a problem with the sandbox's GitHub access (no user is linked to this session). It doesn't look like a problem with the repository. I did not try other ways around the gateway, such as a tarball download from another host.

**Steps I could not run or check**
- `cd` into the clone. No directory exists.
- The "Judges: try it" section of README.md. I could not read it, so I can't say whether it is clear.
- `npm ci`, `npm run typecheck`, `npm test` and `npm run build:pages`. These need the repository files, so I did not run them.
- Fetching the live URL and checking the built page for the sample buttons and the function URL. I don't know the live URL, because it is in the README. Nothing was checked.
- Anything in a browser, which I couldn't have done anyway. That includes clicking the sample buttons and trying the app as a judge would.

**Changes**
- I changed, committed and pushed nothing. The workspace has no files from this repository.

**What would unblock this**
- Link a GitHub account to this session so the gateway accepts the clone, then re-run the task.
- Or paste the README's "Judges: try it" and "Run it locally" sections, plus the live URL. I could then fetch the live page and check it, but the npm steps would still need the clone.

## What this shows

- `kiro-cli chat --cloud --repo usv240/what-haunts-this-house --no-interactive` stopped before any sandbox started, with this event: `Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run.` Connecting GitHub to Kiro Web needs the owner's login.
- Without `--repo`, the cloud session did start: engine v3, a Linux sandbox with Node.js v22.23.4 and npm 11.4.2, which fetched the account's learnings and steering. The CLI warned that the local MCP servers in the user settings are not used in a cloud session.
- In that sandbox, `git clone` of the public repository is routed through a Kiro GitHub gateway, which answered `remote: No user principal found for this instance`. A raw README fetch from raw.githubusercontent.com got HTTP 403. So the walkthrough of "Judges: try it" did not run, and nothing about the README was found or fixed.
- How it differed from the local CLI: the sandbox starts empty, without this folder's `.kiro/` steering, hooks, agents or MCP servers, and its network to GitHub goes only through the source provider connection. The local CLI runs the workspace's hooks (the evidence guard fired) and its MCP servers.

Kiro Crew: `kirocrew` is not installed on this machine, and `kiro-cli crew` would install it and start a local gateway. That was not done in an unattended run. Not claimed.
