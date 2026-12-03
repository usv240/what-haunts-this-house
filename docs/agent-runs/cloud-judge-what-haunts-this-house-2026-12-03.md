# Cloud session judge review, Dec 3, 2026

Command: `kiro-cli chat --cloud --repo usv240/what-haunts-this-house`, run by the owner on Dec 3, 2026, as a first-time judge on a fresh clone. Session id f53bcba3-3f38-474e-bc51-5b73dbedfb48. The sandbox said its network mode was "allow all", but every outbound request (the live site, the function URL, npm and PyPI) got HTTP 403 from its proxy. Those failures come from the sandbox, not the project. Below is the session's final report as it wrote it. Two characters the log could not decode were replaced: a dash in "Steps 1 to 5" and an ellipsis before "lambda-url".

# Judge report: What Haunts This House

I could not open the live site from this sandbox, so I did not check any claim against the live page. Every outbound request was blocked by the sandbox proxy. The review covers the repository, the README, and the commands that ran offline.

## 1. "Judges: try it", step by step

The section contains no commands. It gives one live URL and five browser steps.

| Step | Result |
|---|---|
| Open https://usv240.github.io/what-haunts-this-house/ | **Not verified.** `curl` returned `curl: (7) CONNECT tunnel failed, response 403` with `X-Squid-Error: ERR_ACCESS_DENIED 0`. `web_fetch` returned `Error: Failed to fetch URL: HTTP 403: Forbidden`. |
| Steps 1 to 5 (samples, own address, source panel, letter) | **Not run.** They need the page. I also have no browser tool here. |
| Function URL `...lambda-url.us-east-1.on.aws`, CORS preflight | **Not verified.** The same 403 from the proxy. |

The sandbox policy causes these failures, not the project. A judge on a normal network would not see them.

The README's "Run it locally" section is separate from "Judges: try it". I tried it anyway, on Node v22.23.4 and npm 11.4.2.

| Command | Result |
|---|---|
| `npm ci` | **Failed.** `npm error code E403` / `npm error 403 403 Forbidden - GET https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz`. The registry is blocked here. |
| `npm test` | **Failed.** `sh: line 1: vitest: command not found`, because `npm ci` did not finish. |
| `npm run check:fixtures` | Passed: `fixtures ok`. It needs no install. |
| `npm run evidence:verify` | Passed: `evidence log ok: 78 entries`. It needs no install. |
| `npm run check:mcp` | **Failed.** `ERR_MODULE_NOT_FOUND`, because dependencies are not installed. |

## 2. Claims and their sources

Backed by the repository:
- **Headline figures.** The Dec 3 counts (418,101 lead, 48,066 galvanized, 2,013,360 unknown, 5,863,097 total) are in `docs/headline.md`. The query is cited, and the grouped reply is in `fixtures/nylsl/grouped-categories.json`. I checked the sums: 418,101 + 48,066 + 2,013,360 = 2,479,527. Adding 3,383,527 and 43 gives 5,863,097. The fixture has 27 groups, as stated.
- **CI evidence.** Run 47143744035 and "417 tests in 33 files" appear in `.kiro/specs/04-headline-and-deploy/tasks.md`.
- **Browser access to each source.** Part 6 of `docs/sources/verified.md` covers this.
- **The 162 calls a second burst figure.** It appears in `docs/agent-runs/power-aws-core-template-review-2026-12-03.md`.

Not backed, or only weakly backed:
- **Live-page figures.** I could not check them (see above).
- **"Within about ten seconds."** I found no measurement behind it. The `tasks.md` check mentions a burst of 10 lookups, not timings.
- **Haiku price of 0.11 and 0.55 USD per million tokens.** The README says it comes from third-party listings. The only repository trace is a one-line note in the AWS template review. The listings are not named or linked, and the README's own wording shows the figure is unconfirmed.
- **"Worst-case hour 0.46 USD" and "30.9 USD before spec 05".** These come from code in `cost.ts`. They depend on the unconfirmed Haiku price and on "nobody can make Lambda replace an instance at will". Nothing cites that second assumption.
- **"Claude Haiku 5.5" and the `us.anthropic.claude-haiku-5-5` inference profile.** I did not verify that this model ID exists. The repository only repeats it.
- **Counts that depend on live data.** "Updated Oct 6, 2026" is cited. The 24-hour cache and the 500-entry limit are not cited in the README.
- **Dates.** The file `docs/agent-runs/judge-audit-2026-12-04.md` and the README's "Dec 4 shipping scope" are dated after today's date, Dec 3, 2026. Either the date is a typo or the files are pre-dated.

## 3. Kiro power and MCP server

The README never mentions the power or the MCP server. A search for "power" and "mcp" in `README.md` returns nothing. The README's "How Kiro built this" section also omits the `agents/` folder and the `powers/` folder. A judge must find `powers/haunted-records/` and `.kiro/settings/mcp.json` unaided, and there are no install instructions.

I ran the server directly over stdio:
- `initialize` answered with `protocolVersion` 2025-06-18 and server `haunted-records` 0.1.0.
- `tools/list` returned the tools with their schemas.
- `records_for_address` with `1300 Perdido St, New Orleans, LA` returned `The Census address service sent an error. No records were read. Please try again.` This is the expected error handling, because the network is blocked. I could not confirm the real answer.
- `explain_ghost` with `radon` returned `No ghost has that name. Ghost names include The Shutter Puller, The Pipe Keeper, The Cellar Breath and The Floorboard Tide, or use a hazard code such as HRCN.` The README describes radon as a ghost source, and the tool does not accept the word "radon".

Other findings:
- `.kiro/settings/mcp.json` starts the server with `"args": ["powers/haunted-records/server/haunted-records-mcp.mjs"]`. That path is relative. The repository sits in a subfolder of this workspace, so Kiro would not find the file unless it starts in the repo root.
- The power's own `mcp.json` uses `${PLUGIN_ROOT}`, which is fine. It needs the `powers/haunted-records/` folder to be installed as a plugin, and there are no install steps.
- The server runs without `npm ci`, which is good. `check:mcp` does need the install.
- `docs/mcp-runs/haunted-records-mcp-2026-12-03.md` records a Kiro CLI run with two refused calls. I could not repeat it here.

Verdict: the server starts and speaks MCP offline. I could not confirm that the documented lookups return real answers, and the README gives no documentation for the power.

## Ten fixes for a first-time judge

1. **Put commands in "Judges: try it".** Add an offline path. For example, `node scripts/check-fixture.ts --all`, `npm run evidence:verify`, and one test command, each with its expected output.
2. **Add a "Judges: try the power" section.** Give the folder, the install steps for Kiro, and one example call with its expected counts.
3. **Make the workspace MCP path work from any folder.** In `.kiro/settings/mcp.json`, use an absolute or workspace-relative path, or document that Kiro must open the repo root.
4. **Accept plain words in `explain_ghost`.** `radon` should work, or the error message should list the hazard codes as well as the ghost names.
5. **Show the first screen.** Put the headline number and one screenshot above "Judges: try it", so a judge can check the page without a browser.
6. **Say what to do if the live URL is blocked.** Add a line saying the sample works with no network call, and link `docs/screenshots/`.
7. **Cite the Haiku price.** Name and link the third-party listing, or remove the 0.46 and 30.9 USD figures.
8. **Source the "about ten seconds" claim.** Add a timing measurement to `docs/sources/verified.md`, or change the wording.
9. **Fix the dates.** Explain or correct the Dec 4 references (`judge-audit-2026-12-04.md`, "Dec 4 shipping scope"), or state that they are planned.
10. **Split the README.** Move the cost-guard table and the "Redeploy it" section into `docs/`. The first screen should carry the judge steps, the claim, and the sources.

I made no commits, pushes, or issues. The only change to the repository is whatever `npm ci` left behind, which was nothing because the install failed.

