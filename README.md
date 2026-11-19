# What Haunts This House

Type any US address and meet what haunts it. The lead in the water pipe, the flood zone, the natural hazards and the past disasters on public record for that place appear as ghosts in a drawn house, each with its source. The app then writes the questions to put to the seller or landlord before you sign.

A Kiroween 2026 Costume Contest entry. This README is a stub. Spec 04 turns it into a guide a judge can follow.

## How this repo was made

docs/brief.md was written with Claude Code on Nov 14, 2026, before any Kiro work. Kiro turns it into steering (.kiro/steering), specs, code, tests and hooks (.kiro/hooks). The data sources were re-checked on Nov 18, 2026. The results are in docs/sources/verified.md.

## Run the checks

Needs Node.js 22.18 or later. The scripts run as TypeScript directly under Node.

```
npm install
npm test                  # Vitest, once
npm run typecheck         # TypeScript, no emit
npm run evidence:verify   # check the hash chain in .kiro/EVIDENCE.md
npm run check:fixtures    # every fixture parses and holds only the test address
```

## Evidence log

.kiro/EVIDENCE.md is append-only and hash-chained. Two things write to it, both through scripts/evidence.ts: a hook when a spec task completes, and a Vitest reporter when a property test fails. A third hook blocks direct edits of the file.

## Licence

Apache-2.0. See LICENSE.
