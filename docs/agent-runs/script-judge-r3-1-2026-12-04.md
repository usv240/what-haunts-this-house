# Script judge, round 3, pass 1: house-demo-script.md

Date: 2026-12-04. Judge: independent, read-only. Script: C:/Hackathons/Kiroween 2026/submission/house-demo-script.md.

## Scores

| Criterion | Score |
|---|---|
| Impact | 3.8 |
| Clarity | 3.6 |
| Emotional hook | 3.0 |
| Kiro story | 3.9 |
| Can it win | 3.5 |

## Length

- Spoken words, counted from the voice-over column: 302. At 150 words a minute that is 2:01. It is under 2:45.
- The script header says "about 360, so about 2:25". That is wrong. Fix it to "302, so about 2:01".
- The words are badly spread. The first 30 seconds hold 87 words, which is 174 words a minute. Rows 0:09, 0:15 and 0:24 each run at 180 words a minute. The Kiro section from 1:48 to 2:10 runs at 101 words a minute. A judge hears the numbers rushed and the build story slow.
- The rewrites below come to about 396 words, about 2:38 at 150 words a minute, still under 2:45.

## Opening order: fails as written

Required: a personal statement, then the strongest real number, then impact at scale, then the main action.

| Order in the script | Time | Kind |
|---|---|---|
| "New York's water systems have not yet identified..." | 0:00 | number; its subject is water systems, not a person |
| "Across the US, EPA estimates four million..." | 0:09 | scale |
| CDC line and "one person in ten moved" | 0:15 | harm and scale |
| "Picture a family about to sign a lease." | 0:24 | the person, fourth |
| Type the address | 0:30 | the action |

The person arrives fourth, at 0:24. "Families buying there deserve to know before signing" is an opinion, not a person. Winner pattern 15 asks that the subject of the first sentence be a person. The fix is to move the family line to 0:00 and fold the numbers in after it (rewrite C1 and C2).

## Claims checked against sources

| Spoken claim | Source checked | Result |
|---|---|---|
| Over two million New York lines not yet identified | docs/headline.md: unknown 2,013,360. Live page, first bold line, cites the same. | True |
| EPA estimates four million lead service lines | Live page: "4 million" in `big-number`, cite EPA 7th DWINSA, page updated May 20, 2026 | True, matches screen |
| Lead in a child's blood linked to learning problems, CDC | Live page: "developmental delays, difficulty learning and behavior problems, CDC says" | True; quote "difficulty learning" to match the screen |
| More than one person in ten moved in 2025 | Live page and README line 15: 11.6 percent, ACS 2025 | True |
| Nine public sources, read live from the browser, no key | README line 23 and 107, data.md | True for the app. For Perdido two rows show "Not read" (see below) |
| Each ghost is one record rated high | rooms.ts, data.md source 3 | True |
| Every other record is a lit, quiet room | progress.ts line 96: the disaster declarations "are counted in the attic, never called quiet" | False as worded |
| The Shutter Puller, Very High for hurricanes, December 2025 | rooms.ts line 55 (HRCN), fixtures/nri/perdido-tract.json: HRCN_RISKR "Very High", NRI_VER "December 2025"; SourcePanel.tsx lines 71 and 75 | True |
| Thirty-nine declarations, one tally mark each | fixtures/disasters/orleans-page-1.json: 39 rows, 39 distinct; view.ts countedName | True for the recording of Nov 20. The live count is read on the day and could change |
| The state inventory "reads the line itself"; sample edited | samples.ts line 68 to 71; fixtures/nylsl/edited-address-lead.json, sl_category "Lead" | Edited sample is true. "Reads the line itself" is unclear wording |
| Check the pipe with EPA's own steps | pipe-test.ts lines 7 to 13, PipeTest.tsx line 64 | True. There are five steps and a sixth answer step |
| The page writes the letter, questions and documents | Letter.tsx lines 35 and 59 | True. In the static version it is built from templates, not the model |
| Fifty public buildings never seen, 48 drawn, 2 seconds median | docs/field-study.md Results and Scope: 48 of 50, 2.0 s, held out | True |
| Seven specs | .kiro/specs: 01 to 07 | True |
| Fifty-five correctness properties, each named in a property test | 55 distinct P ids across the seven design.md files; scripts/property-ids.test.ts requires a test whose name starts with each id | 55 is true. The test checks the test name, not that the test is a fast-check property test |
| Failed property test goes into a hash-chained log; entry 85 | .kiro/EVIDENCE.md entry 85: via reporter, property test failed, P06.6, tally marks | True |
| A hook blocks any direct edit to it | .kiro/hooks/guard-evidence-log.json: PreToolUse, matcher lists agent tools (fs_write, str_replace, execute_pwsh and others) | Overstated. It blocks agent tool calls, not a person's editor |
| Read-only Kiro agent sweeps code, site and logs | .kiro/agents/privacy-warden.json: fs_write denied; docs/agent-runs/privacy-warden-2026-12-03.md: 214 files, 21 built site files, 11,528 log events | True. The script leaves out the best part: lines 640 to 652, five issues raised, all fixed, zero findings after |
| Records ship as a Kiro power, count-only | powers/haunted-records/plugin.json description "count-only tools"; skills/explain-house-records/SKILL.md | True |

## Live page check (https://usv240.github.io/what-haunts-this-house/, fetched Dec 4, 2026)

Found in the static HTML: the first bold line (p.personal), "4 million", "Look up the records", "Sample: 1300 Perdido St, New Orleans", "Sample: 16 Example Ave, New York (edited)", "Night". The order on the page is: bold New York line, "4 million" with EPA cite, CDC line, field study, 11.6 percent, replacement cost, then the house with the form on its doorstep. This matches the script's 0:00 to 0:30 directions.

Rendered only after a lookup, and found in packages/web/src: "The records, as they arrive" (App.tsx line 569), "Check the pipe yourself" (pipe-test.ts line 13), "What did you find?" (PipeTest.tsx line 64), "Questions to ask before you sign" (App.tsx line 392, Letter.tsx line 35), "Copy the letter" (Letter.tsx line 59), "Open the public record" and "Version:" (SourcePanel.tsx lines 71 and 75), "Disaster declarations" (rooms.ts line 88, view.ts line 64).

## Would be false or wrong on screen

1. 0:30 direction: "The status list ... moves each source to Answered." For a Louisiana address the New York inventory and the nearby count rows read "Not read" (ROW_WORDS.skipped in App.tsx). The field study also saw the flood map time out in 6 of 50 lookups. Change to: "moves each source to Answered, and the New York inventory and nearby count rows to Not read."
2. 0:30 voice: "Every other record is a lit, quiet room." The disaster declarations are counted in the attic and are never a quiet room (progress.ts line 96). Change "record" to "rating".
3. 1:48 direction: "design.md, the correctness properties table." In spec 06 the properties are a bulleted list under "## 10. Correctness properties", not a table. Change to "the Correctness properties section".
4. 2:00 voice: "A hook blocks any direct edit to it." The hook matches agent tools only. Change to "a Kiro hook stops any agent tool from editing it."
5. 1:48 voice: "each one named in a property test." The check proves the id names a test, not that every test is a fast-check property. Change to "each checked by a test that carries its id."
6. 2:22 direction: "Back on the Perdido house." After 1:08 the page shows the New York sample. Press "Sample: 1300 Perdido St, New Orleans" off camera, or use a frame from 0:45.
7. Script header: "Spoken words: about 360, so about 2:25." The count is 302.
8. Risk, not false: "Thirty-nine" is read live on the day. Add a recording note: read the attic card before recording and say the number it shows.

## Would a cold judge follow it end to end

Mostly. The address, the ghosts, the source panel, the letter and the field study follow in order. Four places lose a newcomer:

- "the state inventory reads the line itself" does not say what an inventory is or what it found. The demo's opening is about lead, and the one shot that shows a lead record never says "Lead".
- "quiet room", "hash-chained evidence log", "correctness properties" and "count-only" are project words used without a picture.
- 16 seconds holds a sample load, the Pipe Keeper, five "Next step" presses and an answer. Cut to the result in the edit.
- The Costume Contest is judged on a haunting interface. The Night theme never appears, and the motion is never named.

## Rewrites, by criterion

### Impact (3.8)

Evidence: the numbers are real and sourced, and the field study is a held-out result. The demo never shows the payoff of the problem it opens with: a record that reads Lead and the request it produces.

I1. Row 1:08. Old: "In New York, the state inventory reads the line itself. This sample is edited so it points to no real home. Anyone can then check the pipe with EPA's own steps."
New: "In New York, the state inventory lists each address's own service line. This edited sample points to no real home. Its row reads Lead, so the Pipe Keeper appears. EPA's own steps let anyone check the pipe with a coin and a magnet."

I2. Row 1:24. Old: "Then the page writes the letter: polite questions for the seller or landlord, and the documents to ask for."
New: "Then the page writes the letter from these records: polite questions for the seller or landlord, the documents to ask for, and a request to the water system that likely serves this address."

### Clarity (3.6)

Evidence: the opening runs at 174 words a minute; two on-screen directions do not match the page (items 1 and 3 above); project words go unexplained.

C1. Row 0:30. Old: "One address. Nine public sources, read live from the browser, no key. Each ghost is one record rated high for this place. Every other record is a lit, quiet room."
New: "One address. The browser asks up to nine public sources directly, with no key. Each ghost is one record rated high. Every lower rating is a lit, quiet room, so you see what was checked."

C2. Row 0:24, cut to a bridge. Old: "Picture a family about to sign a lease. The listing shows the kitchen. This shows the public record."
New (the family moves to 0:00, see E1): "This page shows the public record."

C3. Row 1:48 direction. Old: "the correctness properties table." New: "the Correctness properties section, P06.6 highlighted."

C4. Header. Old: "Spoken words: about 360, so about 2:25 at 150 words a minute, plus pauses." New: "Spoken words: about 396, so about 2:38 at 150 words a minute, plus pauses."

### Emotional hook (3.0)

Evidence: the first sentence's subject is "New York's water systems". The person comes at 0:24. The word "Lead" is never said over the lead record.

E1. Row 0:00 to 0:08. Old: "New York's water systems have not yet identified the material of over two million service lines. Families buying there deserve to know before signing."
New: "Picture a family about to sign for a home. The listing shows the kitchen. It does not show the pipe that brings in their water."
On screen: the first screen at 1440, the empty house and the bold New York line both in frame.

E2. Row 0:08 to 0:18. Old: "Across the US, EPA estimates four million lead service lines. The pipe from the street into the building."
New: "In New York alone, water systems have not yet identified the material of over two million service lines. Across the US, EPA estimates four million lead service lines."
On screen: the bold line, then "4 million".

E3. Row 0:18 to 0:26. Old: "Even low levels of lead in a child's blood are linked to learning problems, CDC says. And in 2025, more than one person in ten moved home."
New: "CDC says even low levels of lead in a child's blood are linked to difficulty learning. In 2025, more than one person in ten moved."

### Kiro story (3.9)

Evidence: every artifact is real and checked. Steering, which holds the honesty rules that shape every line on the page, is never shown. The privacy agent's real result (five issues, all fixed, zero after) is left out. Two lines overstate (items 4 and 5 above).

K1. Row 1:48. Old: "Kiro built it spec first: seven specs, fifty-five correctness properties, each one named in a property test."
New: "Kiro built it spec first: seven specs and fifty-five correctness properties, each checked by a test that carries its id. The honesty rules live in steering, so no line calls a home safe."
On screen: add `.kiro/steering/honesty.md`, rule H4.

K2. Row 2:00. Old: "When a property test fails, it goes into a hash-chained evidence log. A hook blocks any direct edit to it."
New: "Entry 85: the property behind those tally marks failed once, and the log kept it. Each entry is chained by hash, and a Kiro hook stops any agent tool from editing the log."

K3. Row 2:10. Old: "A read-only Kiro agent sweeps the code, the site and the logs for anything that points to a home. And the records ship as a Kiro power, count-only by design."
New: "A read-only Kiro agent sweeps the code, the site and the logs for anything that points to a home. Its first run raised five issues. All five are fixed, and the sweep now finds none. The records also ship as a Kiro power that returns counts, never an address."
On screen: docs/agent-runs/privacy-warden-2026-12-03.md lines 640 to 652, the table "What was done with each finding" and the last line, then powers/haunted-records/skills/explain-house-records/SKILL.md.

### Can it win (3.5)

Evidence: this is the Costume Contest, judged on a haunting interface that is polished and serves the function. The script spends about 54 seconds on the build and the study, and never shows the Night theme. The ending gives no call to try it.

W1. New row after the attic, about 4 seconds. On screen: press "Night", the same Perdido house at night, ghosts still in their rooms. Voice: "The same house at night. Every record stays in its room."

W2. Row 2:22. Old: "What Haunts This House. Meet what is on record before you sign."
New: "What Haunts This House. Type an address at the link, and meet what is on record before you sign."

W3. Recording notes, add: "Read the attic card on the day and say the number it shows." and "After the New York sample, press the Perdido sample off camera before the end frame."

## Revised timetable with the rewrites

| Time | Voice-over | Words |
|---|---|---|
| 0:00 to 0:08 | E1 | 25 |
| 0:08 to 0:18 | E2 | 28 |
| 0:18 to 0:26 | E3 | 25 |
| 0:26 to 0:44 | C2 then C1, while typing and the status list runs | 41 |
| 0:44 to 0:56 | The Shutter Puller line, unchanged | 22 |
| 0:56 to 1:01 | Thirty-nine line, unchanged | 11 |
| 1:01 to 1:05 | W1 | 11 |
| 1:05 to 1:22 | I1 | 43 |
| 1:22 to 1:35 | I2 | 33 |
| 1:35 to 1:45 | Field study line, unchanged | 23 |
| 1:45 to 1:59 | K1 | 33 |
| 1:59 to 2:11 | K2 | 33 |
| 2:11 to 2:29 | K3 | 49 |
| 2:29 to 2:36 | W2 | 19 |

About 396 words, about 2:38 at 150 words a minute. That is under 2:45 but leaves 7 seconds. If pauses push it over, cut "so you see what was checked" from C1 and "Each entry is chained by hash, and" from K2, which saves about 13 words.
