Date note: this file was written on Dec 3, 2026, per commit 4f15b7e (2026-12-03 03:21 EST, git log), for the Dec 4, 2026 submission deadline. Its name carries the deadline date.

# Judge audit, for the Dec 4 submission

Written by Kiro in the Kiro CLI on Dec 3, 2026, at about 03:20 EST (08:20 UTC), for the deadline of Dec 4, 2026, 2:00 pm PT. The file name carries the submission date the owner asked for.

Read: the Kiroween 2026 rules page (Rules.md, kept outside the repository), the live site https://usv240.github.io/what-haunts-this-house/, README.md and every folder in .kiro. The scores are this agent's estimate against the rules text. They are not a prediction of any judge.

## The rules this audit scores against

- Stage One is pass or fail: the project fits the theme and uses the required tools.
- Stage Two has five criteria, each 10 points and 20 percent: Potential Impact, Technological Implementation, Design, Innovation/Idea and Presentation.
- Costume Contest: "Build any app but show us a haunting user interface that's polished and unforgettable. Bring in spooky design elements that enhance your app's function."
- Submission: a public GitHub repository with an open source licence shown in the About section, the /.kiro folder at the root and not in .gitignore, a working app URL, a text description, a public YouTube video under three minutes, and a write-up on how Kiro was used. Pre-existing work must be disclosed.

## Stage One checks

| Check | Result | Source |
|---|---|---|
| Public repository | Pass. Visibility PUBLIC. | `gh repo view`, Dec 3 |
| Licence detected in About | Pass. GitHub reads Apache License 2.0. | `gh repo view` licenseInfo |
| /.kiro at the root, not ignored | Pass after this run. .gitignore held a `.kiro/EVIDENCE.md.lock` line. That is a file pattern, not a folder, but a scripted check for ".kiro" in .gitignore could flag it. The line is removed. | .gitignore |
| Working app URL | Pass. The live site answered, and the visual check opened both samples there at 390, 768 and 1440 px. | `node scripts/visual-check.ts --url ...`, Dec 3 |
| Video | Open. No video exists in the repository or the README. | README |
| Pre-existing work disclosed | Pass. docs/brief.md (Nov 14, Claude Code) is disclosed in the README. Nov 14 is inside the Submission Period, which began Oct 30. | README, Rules.md section 4 |
| Kiro use | Pass. Specs, steering, hooks and an evidence log are in .kiro. | .kiro |

## Scores and every place a judge could take points off

### Potential Impact: 7 of 10

The case is real and sourced: someone about to buy or rent, and a headline number from the New York inventory (2,479,527 of 5,863,097 lines lead, galvanized requiring replacement or not yet identified, docs/headline.md).

Points a judge could take off:

1. The service line record exists only for New York State. A judge who types an address in another state sees no service line ghost. The README says the inventory is New York's, but the first screen does not say it before the lookup. Not changed: the first screen text is set by spec 02 requirement 1, and the checked list already names the skip after a lookup.
2. Most records describe a tract, a county or a ZIP code, not the building. The page says so on every line, which is honest but can read as less useful. Not a gap to fix.
3. No user quote or test with a real buyer or renter. Cannot be fixed without inventing one.
4. The letter cannot be sent from the page. It can be copied or printed. Within scope.

### Technological Implementation: 7 of 10

Strong: four specs with EARS criteria and property ids, six steering files, three hooks, a hash-chained evidence log, 381 tests in 29 files (CI run 47065136864), property tests named by id, and a visual check in CI.

Points a judge could take off:

1. No MCP server, no Kiro power and no custom agent. The rules list these by name. Not fixed: adding an unused agent or power to the repository would be padding, and saying one was used would be untrue.
2. The CLI tasks have no task entry in the evidence log. Fixed as far as is honest: .kiro/README.md now lists every task without an entry and explains why no sanctioned path exists (the guard blocks the append command outside the hook, and the code allows only `via: hook` and `via: reporter`). The guard is unchanged and the log was not edited.
3. Many Dec 3 tasks were written with their tests in one step, with no separate Red run. The task notes say so. The phone layout task in this run did run Red first (evidence entry 71, P02.6).
4. The server version and the Bedrock model step are built and tested with fakes, but not deployed, and no model call has been made. Spec 04 task 4 stays open. Not fixable here: it needs the owner's AWS Amplify console steps.
5. The README said 379 tests in 28 files. Fixed: it now cites CI run 47065136864 with 381 tests in 29 files.

### Design: 7 of 10 before this run, 8 of 10 after

Strong: the house is the interface, each ghost sits where its hazard enters, quiet rooms are lit, the attic door frame carries the disaster marks, a night theme, reduced motion, axe-core zero violations, and 44 px targets.

Points a judge could take off:

1. The quiet room labels did not fit a phone-sized drawing, and the drawing alone did not say which card belonged to which room. Fixed: each room with a record has a numbered marker on the drawing, and its card carries the same number (spec 02 rev 0.2, criterion 02:3.8, property P02.6).
2. The label "street main" overlapped the Pipe Keeper ghost at 390 px. The new visual check found it on its first run. Fixed: the label is two short lines.
3. No automatic check that nothing overlaps at phone, tablet and desktop widths. Fixed: scripts/visual-check.ts runs in CI on every push and fails on any overlap or sideways scroll.
4. Light is the default, so the first look is less spooky than the night theme. Not changed: the design steering sets light as the default.
5. The drawing is simple flat SVG. A judge comparing costume entries may want more atmosphere. Not changed in this run: any new motion or art would need its own spec revision.

### Innovation/Idea: 8 of 10

Strong: eight keyless federal and state sources combined at one address, with each record shown as a ghost and a letter built from the records.

Points a judge could take off:

1. Hazard lookups by address exist elsewhere, for example FEMA's own map viewers. The README does not say what is different. The difference is in the README already in practice (ghost per record, scope words, the letter), so no new claim was added.

### Presentation: 4 of 10 now, more once the video exists

Points a judge could take off:

1. No demo video. The rules say the video is required, and Presentation is judged mostly on it. Not fixable by Kiro: the owner records and uploads it. The script is in the submission draft.
2. The README had no image of the page. Fixed: docs/screenshots/perdido-1440.png and perdido-390.png, taken by the visual check from the Perdido sample, are in the README.
3. The README did not name the category. Fixed: the first line now says "Kiroween 2026 entry, Costume Contest category."

## Costume Contest fit

The spooky elements carry the function: a ghost appears only for a record rated high, its motion shows where the hazard enters, and opening it shows the public record. Quiet rooms show what was checked. That matches "spooky design elements that enhance your app's function". The weak points are the light default and the simple art, listed under Design.

## Fixed in this run

| Gap | Fix | Where |
|---|---|---|
| Room labels do not fit at 390 px | Numbered room markers and numbered cards | packages/web/src/House.tsx, globals.css, spec 02 rev 0.2 |
| No overlap check | Visual check in CI at 390, 768 and 1440 px | scripts/visual-check.ts, .github/workflows/ci.yml |
| "street main" over the Pipe Keeper | Two-line label | packages/web/src/House.tsx |
| CLI tasks missing from the evidence log, unexplained in .kiro | Reason and task list | .kiro/README.md |
| .gitignore names a path under .kiro | Line removed | .gitignore |
| No screenshot, no category, old test count | Added and updated | README.md |

## Left for the owner

1. Record and upload the demo video, public on YouTube, under three minutes, and add the link to Devpost.
2. Deploy the server version on Amplify Hosting if there is time, then check the `X-Forwarded-For` entry (01:17.6). Until then, the write-up must not say a model wrote any line a judge will see.
3. Decide whether to add the New York limit to the first screen. It would be a spec 02 requirement 1 change.
