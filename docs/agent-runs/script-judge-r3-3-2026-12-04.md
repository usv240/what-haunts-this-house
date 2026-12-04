# Script judge, round 3.3: What Haunts This House demo script

Date: 2026-12-04. Script judged: `C:/Hackathons/Kiroween 2026/submission/house-demo-script.md`. Read-only review; this file is the only one written.

## Scores

| Measure | Score | One-line reason |
|---|---|---|
| Impact | 4.4 | Any US address, a held-out field study (48 of 50 drawn, 2.0 s median) and a letter at the end. No figure in the buyer's own money is spoken, though the page shows one. |
| Clarity | 4.2 | The steps match the live page. The time column overlaps twice and ends at 2:30 while the voice runs 2:39, and five figures arrive in the first 29 seconds. |
| Emotional hook | 3.7 | The opening follows the owner's rule, but the family appears once, without the CDC child line beside it, and never returns. |
| Kiro story | 4.3 | Specific and checkable: specs, 55 properties, an evidence entry, a guard hook, a read-only agent, a power. It runs 108 words (43 s) against a 30 s target, and the entry 85 attribution is not proven. |
| Can it win | 4.2 | It has real input, a finished deed and a measured result, which are the winning patterns. The person thread and the money figure are what is missing. |

Spoken words now: 398, or 2:39 at 150 words a minute, plus the 3 s silent hold: about 2:42. That is under 2:45 with 3 s to spare.
Spoken words after the rewrites below: 393, or 2:37, plus the 3 s hold: about 2:40.

## Anything false or unproven on screen

1. **Unproven, likely wrong: "Entry eighty-five ... It caught a group of five split across two rows."** `.kiro/EVIDENCE.md` holds two P06.6 failures: entry 85 (2026-12-04T08:48:33Z) and entry 86 (08:50:53Z). Both have the same detail line, so the log does not say which failure was which. `.kiro/specs/06-field-study-and-first-screen/tasks.md` lines 118 to 119 describe two P06.6 failures in order. The first was red run 2 against a stub ("expected [] to have a length of 1"). The second came in Green: "P06.6 found a group of five split across two rows". On that order, entry 85 is the stub failure and entry 86 is the split. Fix: do not name the entry number. Show entries 85 and 86, then tasks.md line 119, which states the split in Kiro's own task notes (rewrite K2).
2. **Loose: "this page drew the house for forty-eight".** `docs/field-study.md` "Method" says the run called `createRecordsService` and the page's `viewModel` from Node, not the page in a browser. The page's own line says "the house was drawn for 48". Say "this app" (rewrite I1).
3. **Script defect, not false: the time column.** The rows 0:29 to 0:35 and 0:29 to 0:44 overlap, as do 1:05 to 1:11 and 1:09 to 1:25. The last row ends at 2:30, but the spoken take runs 2:39. Re-time the rows from the recorded take (rewrite C1).

Everything else was checked and holds:
- Live page, fetched Dec 4, 2026: the personal line is first, word for word line 3 of the house section of `personal-lines.md`. The "4 million" display number and its EPA source follow it (the raw HTML has `big-number` "4 million"). Then come the CDC line, the field study, 11.6 percent and the $1,920 to $5,400 cost. The page has the "Night" button, "Look up the records", "Sample: 1300 Perdido St, New Orleans" and "Sample: 16 Example Ave, New York (edited)".
- `packages/web/src/progress.ts` lines 37 to 42 hold the status labels Waiting, Reading, Answered and Not read. `App.tsx` line 569 holds "The records, as they arrive".
- The Shutter Puller is `rooms.ts` line 55, HRCN, on the roof. `fixtures/nri/perdido-tract.json` gives HRCN_RISKR "Very High". The five Perdido ghosts are all NRI ratings (HRCN, CWAV, HAIL, LTNG, IFLD), so "each ghost is one record rated high" is true here. `SourcePanel.tsx` lines 71 and 75 hold "Version:" and "Open the public record".
- 39 declarations "from 1998 to 2026" (spec 06 tasks.md line 122). "This parish" follows H1.
- The New York sample row is `fixtures/nylsl/edited-address-lead.json`. The Pipe Keeper is in the basement. "Check the pipe yourself", "What did you find?" and "I cannot tell" are in `pipe-test.ts` and `PipeTest.tsx`. The scratch and magnet steps quote EPA.
- `Letter.tsx` holds "Questions to ask before you sign" and "Copy the letter".
- `.kiro/specs/` holds 7 spec folders. The design.md files name 55 distinct property ids (28, 8, 5, 1, 5 and 8), and `scripts/property-ids.test.ts` checks that each one has a test that starts with its id. H4 is in `.kiro/steering/honesty.md`.
- `.kiro/hooks/guard-evidence-log.json` is a PreToolUse hook. Its matcher covers the file tools and the shell tools.
- `docs/agent-runs/privacy-warden-2026-12-03.md` records a read-only agent (fs_write denied). It swept 214 tracked files, 21 built site files and 11,528 log events, and found its own detector rules too wide in four places. Each was fixed with a test. `powers/haunted-records/skills/explain-house-records/SKILL.md` and `server/haunted-records-mcp.mjs` exist.

## Against the owner's opening rule

| Step | Script | Verdict |
|---|---|---|
| 1. Personal statement, sourced line word for word | 0:00, line 3 of personal-lines.md | Met |
| 2. Strongest real number with its citation | 0:09, "four million", EPA, with the source line on screen | Met |
| 3. This project's measured result and impact at scale | 0:15, the CDC line comes first, then the field study, then 11.6 percent | Partly met: the CDC line sits between steps 2 and 3. Moving it into the family beat restores the order (rewrite H1). |
| 4. The main action | 0:29, the address is typed | Met |

The other required parts:
- One story about one person: a labelled hypothetical ("Picture a family"), which is allowed. It is used once and then dropped.
- One real number: met.
- The product on real input: the Perdido address is typed live.
- About 30 s of Kiro: 43 s now, 34 s after the rewrites.
- The field study as proof: in the voice at 0:15, and a silent 3 s hold on the table at 1:37.
- One closing line: two sentences now, one after the rewrite.
- Under 2:45: met.

## Rewrites, by score

### Impact (4.4)

**I1, 0:15 to 0:29.** The rewrite adds the buyer's money figure, which the page already shows in this frame (`opening.ts` COST_LINE, EPA 89 FR 86418). It also fixes "this page" and moves the CDC line out (see H1).
- Old: "CDC says even low levels of lead in a child's blood are linked to difficulty learning. On fifty public buildings it had never seen, this page drew the house for forty-eight, in two seconds at the median. In 2025, more than one person in ten in the US moved home, Census says."
- New: "On fifty public buildings it had never seen, this app drew the house for forty-eight, in two seconds at the median. More than one person in ten in the US moved home in 2025, Census says. Replacing the customer's part of a lead line costs a median of 3,273 dollars, EPA estimates."

### Clarity (4.2)

**C1, the time column.** Replace the times with these:
- 0:00 to 0:10 personal line;
- 0:10 to 0:17 four million;
- 0:17 to 0:37 field study, movers, cost;
- 0:37 to 0:54 family;
- 0:54 to 1:08 lookup;
- 1:08 to 1:16 Shutter Puller;
- 1:16 to 1:21 attic;
- 1:21 to 1:26 Night;
- 1:26 to 1:43 New York and Pipe Test;
- 1:43 to 1:57 letter;
- 1:57 to 2:00 field study hold;
- 2:00 to 2:35 Kiro;
- 2:35 to 2:40 close.

Then set the cuts from the recorded take. Change the header to "about 393 words, about 2:40 with the hold".

**C2: one figure per beat.** I1 and H1 together leave the 0:00 to 0:37 run with one figure per sentence, and the child line moves to the family. No further words are needed.

### Emotional hook (3.7)

**H1, 0:29 family beat.** Keep the frame at 1440 px so the CDC line and the empty house show together.
- Old: "Picture a family with a small child, about to sign for a home. The listing shows the kitchen. This page shows the public record."
- New: "Picture a family with a small child, about to sign for a home. CDC says even low levels of lead in a child's blood are linked to difficulty learning. The listing shows the kitchen. This page shows the public record."

**H2, 1:25 letter beat.** This brings the family back at the deed.
- Old: "Then the page writes the letter from these records: polite questions for the seller or landlord, the documents to ask for, and a request to the water system that likely serves this address."
- New: "Then the page writes that family's letter from these records: polite questions for the seller or landlord, the documents to ask for, and a request to the water system that likely serves this address."

### Kiro story (4.3)

Rewrites K1 to K3 bring the Kiro section from 108 words to 88, about 35 s.

**K1, 1:47.**
- Old: "Kiro built it spec first: seven specs and fifty-five correctness properties, each checked by a test that carries its id. The honesty rules live in steering, so no line calls a home safe."
- New: "Kiro built it spec first: seven specs, fifty-five correctness properties, each with a test that carries its id. Steering holds the honesty rules, so no line calls a home safe."

**K2, 2:02.** This fixes the unproven entry number. On screen, show evidence entries 85 and 86 (P06.6, "via: reporter"), then line 119 of `.kiro/specs/06-field-study-and-first-screen/tasks.md`, then `guard-evidence-log.json` "PreToolUse".
- Old: "Entry eighty-five: the property behind those tally marks failed. It caught a group of five split across two rows. The log is chained by hash, and a Kiro hook blocks every file and shell tool from editing it."
- New: "One property caught a group of five tally marks split across two rows. Failures land in a hash-chained log that a Kiro hook guards."

**K3, 2:13.** The new line gives the sweep's own number from `privacy-warden-2026-12-03.md` line 578.
- Old: "A read-only Kiro agent sweeps the code, the site and the logs for anything that points to a home. The records also ship as a Kiro power with an MCP server that returns counts, never an address."
- New: "A read-only Kiro agent swept the site and over eleven thousand log lines for anything that points to a home. A Kiro power's MCP server gives the records as counts, never an address."

### Can it win (4.2)

**W1, 2:24 closing.** This makes the closing one line. The title stays on the end card.
- Old: "What Haunts This House. Type an address at the link, and meet what is on record before you sign."
- New: "Type any US address at the link, and meet what haunts it before you sign."

With I1, H1, H2 and K1 to K3, the script carries a money figure, a person who returns at the deed, and a Kiro section where every claim is on screen. Those were the gaps between this script and the winning pattern (Patterns 11, 15 and 20 in winner-patterns.md).

## Word count after the rewrites

| Row | Words |
|---|---|
| Personal line | 24 |
| Four million | 18 |
| I1 | 53 |
| H1 | 41 |
| Lookup | 34 |
| Shutter Puller | 20 |
| Attic | 11 |
| Night | 12 |
| New York and Pipe Test | 43 |
| H2 | 34 |
| K1, K2, K3 | 30, 25, 33 |
| W1 | 15 |
| Total | 393 |

393 words take 2:37 at 150 words a minute. With the 3 s hold, the video runs about 2:40, under 2:45.
