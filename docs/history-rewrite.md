# Commit history rewrites

House's history was rewritten twice. No file in the latest commit changed either time.

1. **Nov 21, 2026:** a privacy rewrite. It replaced values that could identify real households (a ZIP code, an install date, a location id, a tract, 2 real homes, a real-looking Queens address and 2 real street examples) with made-up values in every commit, and purged the old objects.
2. **Nov 22, 2026:** the `Co-Authored-By` trailers were removed from every commit message, so every commit got a new hash. The task 2 commit message lists the Nov 21 mapping, and this rewrite updated the hashes in that list to the current ones. Its last sentence, which says the first 2 commits are unchanged, was true on Nov 21 but not after Nov 22.

Later on Nov 22, 2026, commit messages were reworded a second time: tool credits in the check notes (who ran a check, who found a fix) were dropped, and the facts in those notes were kept. No file in any commit changed. The "Now" column gives the current hash.

Notes, spec files and messages written earlier cite the older hashes. This table maps every generation to the current hash.

| Before Nov 21 | Nov 21 to 22 | After the trailer rewrite | Now | Commit |
|---|---|---|---|---|
| 41979a1 | 41979a1 | 80aae20 | 751e057 | docs: project brief, written before any Kiro work on this repo |
| fde960a | fde960a | 1235aa6 | 0d56ca5 | docs: add the New York lead service line inventory to the brief |
| 9a900de | a6c8b36 | c646889 | 3f7e8db | chore: steering, hooks, evidence log and scaffold (step 1) |
| e6fd22c | 7c42fc7 | 13f7832 | f532e5e | Step 2: sources 6 to 8, hook trace, spec 01 requirements draft |
| 4b5b814 | d175321 | 50f3a02 | 8ce4e77 | Spec 01 requirements revision 0.2, steering updates |
| 9e71c4d | 77f5aa6 | 3acd59a | f20d4e4 | Spec 01 requirements revision 0.3 (approved) and design draft |
| eb15f61 | 8c4ba56 | b7cc510 | 2fba521 | Spec 01 requirements 0.4, design 0.2, tasks |
| b7a435a | 111997b | b789814 | 1ef7ede | Spec 01 requirements 0.5, design 0.3 and task 1: package and harness |
| 3346d0a | b3f4af1 | c9ed22b | 61a57d5 | Spec 01 design 0.4 and tasks 0.2: redact New York data before writing |
| (none) | 421577e | 98d43e5 | f0f7fe9 | Spec 01 task 2: fixtures, with New York rows redacted before writing |
| (none) | 6b7e6a7 | 50865bc | 089e3e0 | Spec 01 task 3: normalizers |
| (none) | (none) | dd6a66b | ec77cfe | Spec 01 task 4: honesty module; requirements 0.7 layout |
| (none) | (none) | 14f0a94 | 1ef048e | Spec 01 requirements 0.6, design 0.5: installation dates in 3 forms |
| (none) | (none) | bb12e00 | b364e98 | docs: map old commit hashes to new after the history rewrites |
