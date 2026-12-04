# Script judge, round 3.2: What Haunts This House demo video

Judged on Dec 4, 2026, read-only, against `submission/house-demo-script.md`, the owner's opening-order rule, `Rules.md` (Presentation and the other four criteria, video under 3 minutes), `winner-patterns.md` (Patterns 15, 16, 19, 20, 21), the live page and the repository.

## Scores

| Criterion | Score |
|---|---|
| Impact | 4.4 |
| Clarity | 4.1 |
| Emotional hook | 3.9 |
| Kiro story | 4.2 |
| Can it win | 4.1 |

Length: 383 spoken words, 2:33 at 150 words a minute. Under 2:45. The script header says "about 390" and "about 2:36"; both are close enough.

Two lines are false and must change before filming (see "False on screen or in the voice-over"). The rest is accurate.

## False on screen or in the voice-over

1. **0:29 to 0:44, on screen: "and the New York inventory and nearby count rows to Not read."** False for Perdido. `packages/web/src/progress.ts` `startRows()` leaves out the nearby row, and `applyRow()` removes it when source 9 is skipped ("Source 9 is a row only when a covered layer is read"). New Orleans is not a covered system, so no nearby row ever shows. Only the New York inventory row goes to "Not read".
   - Old: "The status list "The records, as they arrive" moves each source from Waiting to Answered, and the New York inventory and nearby count rows to Not read."
   - New: "The status list "The records, as they arrive" moves each source from Waiting to Reading to Answered, and the New York inventory row to Not read."
2. **2:02 to 2:13, voice: "the property behind those tally marks failed once".** False. `.kiro/EVIDENCE.md` holds P06.6 failures at entry 85 (2026-12-04T08:48:33Z) and entry 86 (08:50:53Z). It failed twice. The fix to the line also adds the real bug, from `.kiro/specs/06-field-study-and-first-screen/tasks.md` line 119: "P06.6 found a group of five split across two rows (25 marks drew 4 cross strokes)". See the Kiro story rewrite below.

Minor overclaims, not false on screen but a technical judge could object:

3. **1:09 to 1:25, voice: "the state inventory lists each address's own service line."** Some rows are street-level (honesty rule H3, `fixtures/nylsl/edited-street-level.json`), and the inventory lists lines, not one per address. Rewrite below.
4. **2:02 to 2:13, voice: "a Kiro hook stops any agent tool from editing the log."** `.kiro/hooks/guard-evidence-log.json` matches named file and shell tools only (`fs_write`, `fs_append`, `str_replace`, `delete_file`, `smart_relocate`, `execute_pwsh`, `execute_bash`, `control_pwsh_process`). "Every file and shell tool" is what it does. Rewrite below.

## What was verified true

| Script claim | Evidence |
|---|---|
| Opening line is personal-lines.md line 3, word for word | `submission/personal-lines.md`, What Haunts This House, line 3; `packages/web/src/opening.ts` `PERSONAL_LINE`; live HTML shows it first |
| "4 million" with its EPA source line, then CDC, then field study, movers, cost | Live HTML order: `big-number` "4 million" at char 4665, "difficulty learning" 5508, "field study" 5874, "11.6 percent" 6172. The page line "This page shows what the public records say" also sits between CDC and the field study; harmless |
| Empty house with the form on its doorstep | `App.tsx` lines 333 to 360: `EmptyHouse`, then `div.doorstep` with the form and "Look up the records" |
| The Shutter Puller, roof, Very High, "Version: December 2025", "Open the public record" | `rooms.ts`: HRCN to roof, name "The Shutter Puller"; `fixtures/nri/perdido-tract.json`: HRCN_RISKR "Very High", NRI_VER "December 2025"; `SourcePanel.tsx` lines 71 and 75 |
| 39 declarations for Perdido | `fixtures/disasters/orleans-page-1.json`: metadata.count 39, 39 distinct disasterNumber values; tasks.md line 152: "39 marks for Perdido" |
| "Night" button exists | `App.tsx` line 269, `theme.ts` `themeLabel`: "Night" on a light first visit; live HTML has `night-btn` and `>Night<` |
| New York sample button, edited, row reads lead, Pipe Keeper | `samples.ts` button "Sample: 16 Example Ave, New York (edited)"; `fixtures/nylsl/edited-address-lead.json`: `sl_category` "Lead", `customer_sl_material` "Lead including lead-lined" (public side "Copper"); `rooms.ts` `ghostName`: service line, not unknown, is "The Pipe Keeper" |
| Pipe Test mentions scratching and a magnet | `pipe-test.ts`: `PIPE_OPEN` "Check the pipe yourself", `PIPE_INVITE` "a key or a coin and a magnet", steps "Scratch the pipe gently with a key or coin" and "Hold a magnet to it", choices "Hard to scratch, and a magnet sticks" and others; `PipeTest.tsx` legend "What did you find?" |
| "Questions to ask before you sign", "Copy the letter", water system request | `Letter.tsx` lines 35, 38 ("To the water system"), 59 |
| 50 buildings never seen, 48 drawn, 2.0 s median | `docs/field-study.md` lines 36, 39, 73 (held-out, "none of them is in any test or fixture") |
| Seven spec folders | `.kiro/specs/01` to `07` |
| 55 correctness properties | 55 distinct `P<nn>.<n>` ids across the design.md files (01: 28, 02: 8, 03: 5, 04: 1, 05: 5, 06: 8, 07: 0); `scripts/property-ids.test.ts` checks each has a test named by it |
| "Correctness properties" section in spec 06 design.md with P06.6 | `.kiro/specs/06-field-study-and-first-screen/design.md` line 103 "## 10. Correctness properties", P06.6 at line 110 |
| Entry 85, "via: reporter", "property test failed", P06.6 | `.kiro/EVIDENCE.md` entry 85 |
| Hook is PreToolUse | `.kiro/hooks/guard-evidence-log.json` |
| Read-only privacy agent sweeps code, site and logs | `.kiro/agents/privacy-warden.json` (fs_write denied); `docs/agent-runs/privacy-warden-2026-12-03.md` line 37: 214 tracked files, 21 site files, 11,528 log events |
| Power returns counts, never an address | `powers/haunted-records/skills/explain-house-records/SKILL.md`, `server/haunted-records-mcp.mjs` |

## Opening order, judged within the owner's rule

1. Personal statement: line 3 of personal-lines.md, word for word, and it is the page's first line. Pass.
2. Strongest real number with its citation: "4 million", with "EPA estimates" spoken and the EPA source line on screen. Pass.
3. Impact at scale: CDC on children, then movers. Pass, but the movers line has no source spoken and no link to the problem. Rewrite under Impact.
4. Main action: the family, then the lookup at 0:29. Pass. "Picture a family" is a named hypothetical and the script says so; it invents no story.

## Timing per row

The voice runs about 2:33 against a time column that ends at 2:30. These rows hold more words than their slot at 150 words a minute: 0:00 (24 words in 9 s), 0:15 (25 in 8 s), 1:09 (43 in 16 s), 1:25 (33 in 12 s), 2:02 (33 in 11 s), 2:13 (33 in 11 s). Re-time the column in the edit; the total stays under 2:45. The rewrites below cut 2:02 and 2:13 slightly.

## Impact: 4.4

Evidence: three cited figures in the first 23 seconds (2,013,360 New York lines, 4 million US lines, CDC), a real lookup at 0:29, and a held-out field study with a measured rate. What holds it under 5: the movers line floats free of the problem and carries no spoken source.

- Old: "CDC says even low levels of lead in a child's blood are linked to difficulty learning. In 2025, more than one person in ten moved."
- New: "CDC says even low levels of lead in a child's blood are linked to difficulty learning. In 2025, more than one person in ten in the US moved home, Census says."

## Clarity: 4.1

Evidence: one address, one sample, every action named by its button label. What holds it under 5: the two false lines above, the overloaded 1:09 row, and "each address's own service line".

- Old (on screen, 0:29): "...and the New York inventory and nearby count rows to Not read."
- New: "...and the New York inventory row to Not read."

- Old (voice, 1:09): "In New York, the state inventory lists each address's own service line. This edited sample points to no real home. Its row reads lead, so the Pipe Keeper appears. EPA's own steps let anyone check the pipe: scratch it, and try a magnet."
- New: "In New York, the state inventory lists service lines by address. This edited sample points to no real home. Its row reads lead, so the Pipe Keeper rises in the basement. EPA's steps let anyone check: scratch the pipe, and try a magnet."

- Old (on screen, 1:09): "cut to "What did you find?" and an answer. EPA's result shows."
- New: "cut to "What did you find?", press "I cannot tell", and EPA's result shows." This keeps the recording note's rule: the shown result never says the pipe is or is not lead.

## Emotional hook: 3.9

Evidence: the opening is a sourced number about lines, not a person (Pattern 15), which the owner's rule allows. The CDC line names the child, but the family at 0:23 has no child, so the two never meet. The Pipe Keeper is the emotional peak and the voice there is procedural. The end line repeats the action without the person.

- Old (0:23): "Picture a family about to sign for a home. The listing shows the kitchen. This page shows the public record."
- New: "Picture a family with a small child, about to sign for a home. The listing shows the kitchen. This page shows the public record."

- Old (2:24): "What Haunts This House. Type an address at the link, and meet what is on record before you sign."
- New: "What Haunts This House. Before you sign, type the address, and meet what is on record under the sink."

The second rewrite still holds: the Pipe Keeper sits in the basement with the service line, and the line makes no claim about any one home. If "under the sink" reads as a claim, keep the old line and change only 0:23.

## Kiro story: 4.2

Evidence: specs, correctness properties named in tests, steering with a named rule, a hash-chained log with a real failure, a PreToolUse hook, a read-only custom agent and a power with an MCP server. That is wide and specific (Rules: "Was a variety of Kiro tools used impactfully?"). What holds it under 5: "failed once" is false, the failure shows no consequence, the hook line overclaims, and MCP is never named although the Rules list it.

- Old (2:02): "Entry eighty-five: the property behind those tally marks failed once, and the log kept it. Each entry is chained by hash, and a Kiro hook stops any agent tool from editing the log."
- New: "Entry eighty-five: the property behind those tally marks failed. It caught a group of five split across two rows. The log is chained by hash, and a Kiro hook blocks every file and shell tool from editing it."

- Old (2:13): "A read-only Kiro agent sweeps the code, the site and the logs for anything that points to a home. The records also ship as a Kiro power that returns counts, never an address."
- New: "A read-only Kiro agent sweeps the code, the site and the logs for anything that points to a home. The records also ship as a Kiro power with an MCP server that returns counts, never an address."

## Can it win: 4.1

Evidence: the category is Costume Contest ("a haunting user interface that's polished and unforgettable", spooky elements that "enhance your app's function"). The script makes the costume functional: ghosts are records, tally marks are declarations, the night theme keeps every record in place. It works end to end on a live URL with no login (Pattern 14). What holds it under 5: the house itself gets about 25 seconds of the 2:33 as a visual subject (0:29 to 0:44, the 4-second night shot), and the two false lines would cost credibility with a technical judge (Pattern 21).

- Old (1:05, 4 s): "The same house at night. Every record stays in its room."
- New (extend the slot to 6 s, take 2 s from 1:37): "The same house at night. The ghosts move where each hazard enters, and every record stays in its room."

This is true: `rooms.ts` `motionFor` gives each hazard its motion class (the Shutter Puller tugs, flood water rises, radon seeps).

- Old (1:37): "We tested it on fifty public buildings it had never seen. It drew the house for forty-eight, in two seconds at the median."
- New: "On fifty public buildings it had never seen, it drew the house for forty-eight, in two seconds at the median."

## Net effect of the rewrites

The rewrites add about 14 words and remove about 12, so the voice stays near 385 words, about 2:34. The two false lines are gone, and each other line still rests on the file named in the script's own source table.
