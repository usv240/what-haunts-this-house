---
inclusion: fileMatch
fileMatchPattern: ["packages/mcp/**", "powers/**", "scripts/privacy-sweep.ts", "scripts/run-record.ts"]
---

# MCP tools and run records

The haunted-records MCP server answers in a chat history, so it holds less than the page.

- Tools are read-only and count-only: ghost names, kinds, sources, scope words, rating words, counts, and each source with its result.
- No tool answer holds a street address, a house number, a ZIP code, a tract id, a county code, coordinates, a date, an IP address or a `Locid`. `guard()` in `packages/mcp/src/tools.ts` checks every answer with `findQuasi()` and sends a refusal instead of any part of an answer that fails.
- Every tool schema has `additionalProperties: false`. An argument outside the schema, or a value naming a quasi-identifier field, is refused before any source is called.
- After any change under `packages/mcp/`, run `npm run build:mcp` and commit the bundle in `powers/haunted-records/server/`. CI runs `npm run check:mcp`.
- A run record is written by `scripts/run-record.ts` from the run's `--output-format stream-json` events, never by hand. It removes account ids, email addresses, home folder names, keys and IP addresses.
- The privacy sweep reports where a hit is, never its value. A new allowed value needs a rule with its reason in `RULES` and a test.
