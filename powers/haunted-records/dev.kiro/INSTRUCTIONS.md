# Haunted records

This power reads the public records about a US home and talks about them without exposing the home. It comes from What Haunts This House (https://github.com/usv240/what-haunts-this-house), where each record rated high for a place appears as a ghost in a drawn house.

## What it covers

- Eight keyless public sources, what each one describes, and the scope word to use for it: the address point, the census tract, the county, the ZIP code or the street.
- The count-only rule: tools answer with ghost names, scope words, counts and source names, never with a value that describes one place.
- The quasi-identifier rules: no street address, no ZIP code next to a date, no census tract id of a looked-up home, no coordinates, no IP address and no `Locid`.
- The ghost-line style: the drawing is spooky, the sentence under each ghost is plain.

## Tools

The `haunted-records` MCP server ships in this power (`server/haunted-records-mcp.mjs`, Node.js 22 or later). It writes no file and keeps no address after the process ends.

| Tool | Use it for |
|---|---|
| `records_for_address` | "What haunts this address?" Answers with the ghosts, the number of quiet rooms, the number of disaster declarations, the flood insurance statement, and each source with its result. |
| `claims_count` | The NFIP flood insurance claims count for a ZIP code, and the number of years with a claim. |
| `explain_ghost` | What a ghost means: its record, the rating rule, its scope word, its room and its source link. No network call. |

Each tool calls the public sources directly from your machine. Each source sees the query and your network address.

## Where to start

Ask "explain the records for 1300 Perdido St, New Orleans" and the `explain-house-records` skill walks through it. Before writing about any record, read the steering files `records-without-the-home.md` and `ghost-lines.md`.
