# Requirements Document

Spec 05: The full Kiro toolbox.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft. Approved in advance by the user on Dec 3, 2026, on these conditions: no verdict, score, reason text or legal wording changes in the app; existing byte budgets kept; axe stays at zero violations; the live static pages make no new network request; synthetic data only in the repository. AWS spending only as requirement 3 allows, with the same guards as the function of spec 04. |

## Introduction

Every Kiro feature is used in this repository for real work on this project, and every use leaves a run record a judge can open. A feature that cannot run here is written down with the command tried and the exact error, and is not claimed.

Words used below:

- A **quasi-identifier** is a value that, alone or with another value, can point to one home. For this spec: a street address or house number, a ZIP code next to a date, coordinates, a census tract id of a looked-up home, an IP address, and the field name `Locid` (a location id used by some flood and claims datasets).
- **Count-only** means a tool answers with counts, ghost names, scope words and source names, and never with a record value that describes one place.
- A **run record** is a file in `docs/agent-runs/` or `docs/mcp-runs/`, written from the run itself, with the date.

## Requirements

### Requirement 1: The haunted-records power

**User Story:** as another builder, I want to install one power and get this project's know-how about reading public records for a home without exposing the home.

#### Acceptance Criteria

1. THE power SHALL live in `powers/haunted-records/` in the Agent Plugins format the Kiro docs give: `plugin.json` with name, version, description, author and keywords; `mcp.json`; `dev.kiro/INSTRUCTIONS.md`; `dev.kiro/steering/`; and at least one skill under `skills/`.
2. THE power SHALL hold: the eight sources this app reads, with the endpoint, the fields taken and the scope word for each; the count-only rule; the quasi-identifier rules (no ZIP plus a date, no `Locid`, no census tract of a home); and the ghost-line style.
3. THE power's `mcp.json` SHALL start the server of requirement 2 from a file inside the power, so the power works outside this repository.
4. THE power SHALL be installed in this workspace with `kiro-cli powers install`, and used once from chat to explain the records for 1300 Perdido St, New Orleans, LA 70112. The transcript SHALL be saved as a run record.
5. IF a published power in the Kiro catalog helps this project, THEN one SHALL be installed and used once, and the run record SHALL say what it did. IF none installs, THEN the exact message SHALL be recorded.

### Requirement 2: The haunted-records MCP server

**User Story:** as a builder in Kiro, I want tools that read the app's own records for an address and answer with counts only, so the chat never holds a value that points to one home.

#### Acceptance Criteria

1. THE server SHALL speak MCP over stdio, with no new runtime dependency, and SHALL use the app's own records service from `packages/records`.
2. THE server SHALL offer three read-only tools: `records_for_address`, `claims_count` and `explain_ghost`. No tool SHALL write a file or keep an address after the call returns.
3. `records_for_address` SHALL answer with the ghost names, each with its kind, source and scope word; the number of quiet rooms; the number of distinct disaster declarations; whether the flood insurance statement applies (H7); and each source checked with its result. It SHALL NOT answer with the matched address, the house number, the ZIP code, the coordinates, the tract id, the county FIPS code, a date or a raw record.
4. `claims_count` SHALL answer with the NFIP claims count for a ZIP code and the number of years with a claim. It SHALL NOT echo the ZIP code and SHALL NOT list a year.
5. `explain_ghost` SHALL answer, for a ghost name or a hazard code, with the record it comes from, the rating rule that makes it a ghost, its scope word, its room and its source link. It SHALL make no network call.
6. IF a tool call asks for a field outside its schema, or names a quasi-identifier (for example `Locid`, `tract`, `coordinates`, `zip` with a date), THEN the server SHALL refuse it with a plain message and call no source.
7. EVERY tool answer SHALL pass an output guard before it is sent. IF the answer holds a quasi-identifier, THEN the server SHALL send a refusal instead, and never part of the answer.
8. Tool text SHALL follow copy.md and honesty.md (H1, H4, H9).
9. THE server SHALL be configured in `.kiro/settings/mcp.json`, called from Kiro for the test address, and the call log SHALL be saved as a run record.
10. IF an AWS documentation or AWS API MCP server connects, THEN Kiro SHALL use it for one real check of the deployed stack, and the log SHALL be saved.

### Requirement 3: A lower worst case for the function

**User Story:** as the owner, I want the most the public function can cost in one hour to be well under 1 US dollar, whatever anyone sends it.

#### Acceptance Criteria

1. THE words route SHALL refuse, with HTTP 400 and before any model call, a body larger than `MAX_WORDS_BYTES`, 8,192 bytes, or more than `MAX_WORDS_ITEMS`, 21 items: the most findings one house can have (18 hazards, the flood zone, radon and the service line).
2. THE words route SHALL allow at most `WORDS_PER_INSTANCE`, 1 model request per instance per fixed 60 second window, for all clients together. A request over it SHALL get HTTP 429 and the existing plain message, and SHALL NOT call the model.
3. THE largest words request a real house sends SHALL fit within `MAX_WORDS_BYTES`.
4. THE worst-case hour SHALL be computed in a test from the named limits, the template's reserved concurrency and memory, and the prices, and SHALL be under 0.50 US dollars. The prices and where each came from SHALL be written next to the constants.
5. THE function's platform log lines (start, end and report) SHALL be dropped with a system log level of WARN, and the log retention SHALL stay 1 day.
6. THE model parameters of the template SHALL have an allowed pattern that no wildcard fits, so a deploy value cannot widen the role. Found by the AWS Core power's CloudFormation review on Dec 3, 2026.
7. THE new function SHALL be deployed to the existing stack and checked with the test address only. The README and the write-up SHALL show the new figures.
8. THE page SHALL be unchanged: when the words route refuses, the page keeps its template lines, as 04:8.2 says.

### Requirement 4: Custom agents with agent hooks

**User Story:** as the owner, I want two agents I can run headless that check privacy and the costume, and leave a report.

#### Acceptance Criteria

1. `.kiro/agents/privacy-warden.json` SHALL be read-only (no write tool, shell limited to read-only commands and the privacy checks) and SHALL sweep the repository, the built site and the function logs for addresses, ZIP plus a date, coordinates, IP addresses and keys.
2. privacy-warden SHALL have a Stop hook that runs the existing privacy checks: `npm run check:fixtures` and `npm run evidence:verify`.
3. `.kiro/agents/house-critic.json` SHALL score the live page against the Costume Contest brief from screenshots at 390 and 1440 px, in the light and night themes, and list its top fixes.
4. EACH agent SHALL run at least once with `kiro-cli chat --agent <name> --no-interactive`. Its report SHALL be saved in `docs/agent-runs/` with the date.
5. EACH finding SHALL be fixed within the approval conditions, or recorded with the reason it was not.
6. At least one agent hook SHALL do real work, and its run SHALL be recorded.

### Requirement 5: A second Kiro surface

#### Acceptance Criteria

1. IF `kiro-cli chat --cloud --repo` works with this account, THEN one cloud session SHALL start from a fresh clone of the public repository, follow only the README's "Judges: try it" section, and report every step that failed or was unclear. The report SHALL be saved in `docs/agent-runs/`, and its findings fixed.
2. IF cloud sessions, Kiro Web or Kiro Crew are not available, THEN the exact message SHALL be recorded and the feature SHALL NOT be claimed.

### Requirement 6: Hooks, steering, specs and property tests used to the full

#### Acceptance Criteria

1. EVERY hook in `.kiro/hooks/` SHALL have a logged run, or SHALL be removed.
2. THE steering files SHALL use inclusion modes where they help, and the design SHALL say why for each.
3. EVERY property in every spec's design.md SHALL have a property-based test whose name starts with its id.

### Requirement 7: The write-up

#### Acceptance Criteria

1. THE README's "How Kiro built this" and the submission write-up's "How Kiro was used" (`../../submission/house.md`, outside the repository) SHALL have one plain paragraph per feature, with the file path and the run record.
2. BOTH SHALL have one "Unexpected uses" paragraph naming the most inventive use in plain words.
3. THE write-up's "Needs confirmation" list SHALL hold anything only the user can confirm.
4. No text SHALL claim a feature that has no run record.
