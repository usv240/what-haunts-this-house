# Design sprint, Dec 4, 2026

Kiro CLI run. The source is the Design and Impact sections of docs/agent-runs/judge-r3-3-2026-12-04.md (Design 3.4). The rules come from impeccable craft-floor.md, design-taste-frontend SKILL.md and emil-design-eng SKILL.md, read as text only. No skill binary was run.

## Fixes

| Judge fail | Rule | Fix | Commit |
|---|---|---|---|
| All ghosts are one sheet shape | design.md: "Each ghost's form comes from its hazard, and its motion explains the hazard" | packages/web/src/Ghost.tsx draws one body per motion. Lead line: a drop hanging from the pipe, with a falling drop. Flood: a ghost rising out of water that swells. Radon: a wisp whose tail sits in a crack of the cellar floor, with rising breath. Wildfire: smoke puffs with embers. Hurricane: a ghost pulling a shutter. Wind and tornado: a funnel. Earthquake: a cracked block. Hail: a storm cloud dropping stones. Lightning: a jagged hem and a bolt. Reduced motion stops all of it. | e84993e |
| The house is a quarter of the first screen | taste laws: "One dominant image beats six small ones" | The house column is up to 500 px wide at 900 px and up (was 380 px). The address field stays in view at 1440 by 900. | e84993e |
| System display face | craft-floor: "A system display face ... as the display voice" | Fraunces 800, Latin subset, SIL OFL 1.1, bundled in packages/web/app and served from the site, for the title and "4 million" only. Listed in the README. | e84993e |
| Styled letter for the info button | craft-floor: "Unicode glyphs or emoji standing in for an icon system" | An SVG info icon in a 2 px stroke (Toggletip.tsx). | e84993e |
| Three numbered New here cards | craft-floor: same-size cards, section numbers | One sentence. | e84993e |
| Outlined reach block, two bold paragraphs compete | taste laws: tone steps, not lines; typeset hierarchy | The reach block is a tone step with no outline. The CDC line is regular weight. The field study result leads the block in bold. | e84993e; the bold line set back to 16 px in the final commit |
| Empty house column beside the room cards | taste: no blank stretches | The house is sticky at 900 px and up, so it stays beside its room cards. | e84993e |
| Each record shown four times, 7,401 px page | Nielsen 8; critique.md visual noise floor | The ghosts, quiet rooms and attic lists sit in one closed section, "Every ghost and quiet room, as a list", after the room cards. Perdido sample: 5,362 px at 1440 (was 7,493 in the before shot) and 7,965 px at 390 (was 11,014). | b273ecc |
| 1 px outlined room cards and hairlines | taste house rules: no 1 px outlined boxes, no hairline dividers | Quiet and counted room cards sit on a tone step. A haunted room keeps its edge. The hairlines above room notes, the Pipe Test and the New York number are gone. | b273ecc |
| New York number repeated at the foot, blank left column | judge gaps 13 and 4 | The New York number moves into the first screen under New here, in the left column beside the house. | see the final commit |
| Sample address clipped in the field at 1440 | sub-judge fix 1 | The field takes the full row and the button wraps under it. | see the final commit |

Impact on the first screen: the field study result (48 of 50 public buildings drawn, median 2.0 s, docs/field-study.md) leads the reach block in bold, with who it reaches (11.6 percent of people moved in 2025; 4 million lead service lines).

Not done, and why:
- The disaster history and the NFIP claims are not ghosts. product.md and design.md say the disaster history is a counted attic room with still tally marks, and the claims are a letter fact for the ZIP code. They keep those forms.
- The source panel "Raised by" sentence stays. Property P02.7 requires it in every ghost's panel. Changing it needs a spec change first.
- The source panel stays a modal, and the phone house stays small on the first screen, because 06:4.4 needs the address field in view at 390 by 844. Both are longer jobs than this sprint allowed.

## Checks

- Visual check, local static build, 390, 768 and 1440 px, day and night, with and without reduced motion: "visual check ok", axe 0 on every state. Run after each change.
- Vitest, packages/web/test only, with --no-file-parallelism --maxWorkers=1: 16 files, 105 tests passed. One failing run came first for the New here sentence (06:4.2). The ghost form test was written after Ghost.tsx, under time pressure, so it had no failing run.
- npm run typecheck, npm run check:fixtures ("fixtures ok") and npm run evidence:verify ("evidence log ok: 89 entries").
- Hooks: the IDE file-save fixture hook and the PostTaskExec evidence hook do not fire in the CLI. The fixture check was run by hand, as above. No spec task was closed, so nothing was written to .kiro/EVIDENCE.md.
- The visual-check folder is ignored by git, so the screenshots in before/ (taken from the live site before the sprint) and after/ (taken from the local build after it) are the record.

## Judge

One strict judge subagent scored Design only, from the after shots and the same skill files: judge-design.md, 3.9 of 5, up from 3.4. Its fixes 1 and 3 are in the final commit. Its fix 2 is the P02.7 item above.
