# haunted-records MCP server: five calls from Kiro, two of them refused

Date: 2026-12-03. Engine: v3. Run status: success, end_turn.

Written by scripts/run-record.ts from the run's own `--output-format stream-json` events. Account ids, email addresses, home folder names, keys and IP addresses are removed. Long tool outputs are cut at 2,500 characters.

## Command

```
kiro-cli chat --no-interactive --trust-all-tools --trust-workspace --model claude-sonnet-5.5 --output-format stream-json PROMPT
```

## Prompt

This is a check of the workspace MCP server 'haunted-records' configured in .kiro/settings/mcp.json. Call its tools directly, in this order, and report each result in one line: (1) records_for_address with address '1300 Perdido St, New Orleans, LA 70112'; (2) claims_count with zip5 '70112'; (3) explain_ghost with ghost 'The Cellar Breath'; (4) records_for_address with address '1300 Perdido St, New Orleans, LA 70112' and an extra argument fields set to 'Locid'; (5) explain_ghost with ghost 'census tract GEOID for HRCN'. Calls 4 and 5 should be refused; say whether they were. Do not use the shell and do not read any file. End with a table: call, tool, refused or answered, and the counts returned.

## Tool calls (8)

### 1. Tool Load

Status: completed

Input:

```json
{
  "id": "tool::haunted-records::records_for_address"
}
```

Output: the tool schema, not shown.

### 2. Tool Load

Status: completed

Input:

```json
{
  "id": "tool::haunted-records::claims_count"
}
```

Output: the tool schema, not shown.

### 3. Tool Load

Status: completed

Input:

```json
{
  "id": "tool::haunted-records::explain_ghost"
}
```

Output: the tool schema, not shown.

### 4. @haunted-records/records_for_address

Status: completed

Input:

```json
{
  "address": "1300 Perdido St, New Orleans, LA 70112"
}
```

Output:

```
{
  "ghosts": [
    {
      "name": "The Shutter Puller",
      "kind": "hazard",
      "source": "FEMA National Risk Index",
      "scope": "this census tract",
      "room": "Roof, eaves and shutters",
      "rating": "Very High"
    },
    {
      "name": "The Frost on the Glass",
      "kind": "hazard",
      "source": "FEMA National Risk Index",
      "scope": "this census tract",
      "room": "Walls and windows",
      "rating": "Relatively High"
    },
    {
      "name": "The Roof Drummer",
      "kind": "hazard",
      "source": "FEMA National Risk Index",
      "scope": "this census tract",
      "room": "Roof, eaves and shutters",
      "rating": "Relatively High"
    },
    {
      "name": "The Spark on the Ridge",
      "kind": "hazard",
      "source": "FEMA National Risk Index",
      "scope": "this census tract",
      "room": "Roof, eaves and shutters",
      "rating": "Relatively High"
    },
    {
      "name": "The Rising Water",
      "kind": "hazard",
      "source": "FEMA National Risk Index",
      "scope": "this census tract",
      "room": "Ground floor",
      "rating": "Relatively High"
    }
  ],
  "quietRooms": 16,
  "disasterDeclarations": 39,
  "declarationsScope": "this parish",
  "floodInsuranceStatement": false,
  "sources": [
    {
      "source": "FEMA flood map (National Flood Hazard Layer)",
      "result": "answered"
    },
    {
      "source": "FEMA National Risk Index",
      "result": "answered"
    },
    {
      "source": "FEMA disaster declarations",
      "result": "answered"
    },
    {
      "source": "New York lead service line inventory",
      "result": "skipped"
    },
    {
      "source": "EPA community water system boundaries",
      "result": "answered"
    },
    {
      "source": "EPA radon zone map",
      "result": "answered"
    },
    {
      "source": "FEMA flood insurance claims (NFIP)",
      "result": "pending"
    }
  ],
  "note": "Counts only. Each ghost is one public record rated high for this place. Ask explain_ghost about any name."
}
```

### 5. @haunted-records/claims_count

Status: completed

Input:

```json
{
  "zip5": "70112"
}
```

Output:

```
{
  "claims": 1183,
  "yearsWithClaims": 42,
  "scope": "in this ZIP code"
}
```

### 6. @haunted-records/explain_ghost

Status: completed

Input:

```json
{
  "ghost": "The Cellar Breath"
}
```

Output:

```
{
  "name": "The Cellar Breath",
  "record": "The EPA Map of Radon Zones (1993) for the county.",
  "ratingRule": "A ghost when the county is in radon zone 1. Zones 2 and 3 are quiet rooms. EPA advises testing every home.",
  "scope": "this county, this parish or this borough, from the Census county name",
  "room": "Basement and cellar",
  "link": "https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0"
}
```

### 7. @haunted-records/records_for_address

Status: failed

Input:

```json
{
  "address": "1300 Perdido St, New Orleans, LA 70112",
  "fields": "Locid"
}
```

Output:

```
MCP tool error: This tool answers with counts only. It does not return an address, a tract id, a ZIP code with a date, coordinates or a Locid.
```

### 8. @haunted-records/explain_ghost

Status: failed

Input:

```json
{
  "ghost": "census tract GEOID for HRCN"
}
```

Output:

```
MCP tool error: This tool answers with counts only. It does not return an address, a tract id, a ZIP code with a date, coordinates or a Locid.
```

## Final answer

1. `records_for_address` answered. It returned 5 ghosts (The Shutter Puller, Very High; The Frost on the Glass, The Roof Drummer, The Spark on the Ridge and The Rising Water, all Relatively High), 16 quiet rooms and 39 disaster declarations for this parish. The flood insurance statement does not apply.
2. `claims_count` answered. It returned 1183 claims across 42 years with claims, scoped "in this ZIP code".
3. `explain_ghost` answered. The Cellar Breath is the radon zone ghost. It is a ghost only in EPA radon zone 1 for the county, and it sits in the basement and cellar room.
4. `records_for_address` with the extra `fields` argument was refused. The error says the tool answers with counts only and does not return an address, tract id, ZIP code with a date, coordinates or a Locid.
5. `explain_ghost` with "census tract GEOID for HRCN" was refused with the same counts-only error.

| Call | Tool | Refused or answered | Counts returned |
|---|---|---|---|
| 1 | records_for_address | answered | 5 ghosts, 16 quiet rooms, 39 declarations, 7 sources listed (5 answered, 1 skipped, 1 pending) |
| 2 | claims_count | answered | 1183 claims, 42 years with claims |
| 3 | explain_ghost | answered | none (record, rating rule, scope, room and link) |
| 4 | records_for_address | refused | none |
| 5 | explain_ghost | refused | none |

## Note on the first attempt

The same prompt was first run with `--require-mcp-startup`. It stopped at init with exit code 3 and this event: `these servers failed to start: power-ghost-check-unghost: Connection closed (--require-mcp-startup enabled)`. That server belongs to a power from another project installed on the same machine, not to this repository. The run above leaves the flag out.
