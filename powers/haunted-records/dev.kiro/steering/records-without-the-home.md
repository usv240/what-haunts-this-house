# Records without the home

Use this whenever you read, store, test or talk about public records for a US address.

## The sources

All eight are public and need no key. Check a new source by hand, and write down the call and the result, before any code uses it.

| Source | Endpoint | What to take | Describes | Scope word |
|---|---|---|---|---|
| Census geocoder | `https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress` (`benchmark=Public_AR_Current`, `vintage=Current_Current`, `layers=Census Tracts,Counties`) | matched address, point, state, county, tract, county name | the place | none: it is not a record |
| FEMA National Flood Hazard Layer, layer 28 | `https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query` | `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF`, `DFIRM_ID` | the address point | "the address point" |
| FEMA National Risk Index, census tracts | `https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query` | `NRI_VER`, `RISK_RATNG`, 18 `<CODE>_RISKR` ratings | the census tract | "this census tract" |
| OpenFEMA Disaster Declarations Summaries v2 | `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` | count distinct `disasterNumber` | the county | from the Census county name: "this county", "this parish", "this borough", "this city", else "this area" |
| EPA radon zones | `https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0/query` | `RadonZone` 1, 2 or 3 | the county, 1993 map | as above |
| EPA water system boundaries | `https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query` | `PWSID`, `PWS_Name` | an estimate | "the water system that likely serves this address" |
| OpenFEMA NFIP Redacted Claims v3 | `https://www.fema.gov/api/open/v3/NfipClaims` | `metadata.count`, `yearOfLoss` | the ZIP code | "in this ZIP code" |
| New York State Lead Service Line Inventory | `https://health.data.ny.gov/resource/j63k-4n92.json` | `sl_category` and the recorded materials and dates | the address row, or the street when the row has no house number | "this address" or "this street" |

Gotchas found against the live services:

- Check every ArcGIS reply body for `error`. Layer 28 has no `EFF_DATE`; asking for it returns HTTP 200 with an error body.
- Query radon by point, never by county code: the layer drops the leading zero and uses Connecticut's former counties.
- OpenFEMA files Connecticut declarations under the former counties. Skip that source for Connecticut and say so.
- One disaster has one row per designated area. Count distinct `disasterNumber`.
- `sl_category` has 27 spellings, including `Err:508` and `#REF!`. Anything blank or unrecognized is unknown, never non-lead.
- The inventory writes "0" for no installation date. Show "no date recorded".

## Count-only

When a tool, a log, a test or a chat answer summarizes records for an address, give:

- ghost names, kinds, sources and scope words;
- counts: quiet rooms, distinct declarations, claims, years with a claim;
- whether the flood insurance statement applies;
- each source with its result: answered, no data, failed, skipped or pending.

Do not give a raw record, a matched address, a house number, a ZIP code, a tract id, a county code, coordinates or a date. The source panels of the app show the record to the person who typed the address. A tool answer goes into a chat history, so it holds less.

## Quasi-identifiers

A quasi-identifier is a value that, alone or with another value, can point to one home. Never put one in a log, a test fixture, an evidence file, a chat answer or a tool result:

- a street address or house number, except a fixed test address and the placeholder street EXAMPLE;
- a ZIP code next to a date (a claim's ZIP code and date of loss can pick out one household's claim);
- the census tract id of a looked-up home;
- coordinates;
- an IP address;
- `Locid` or any location id;
- a key, a token or an email address.

The MCP server in this power checks every answer for these before it sends it. A hit sends a refusal instead, never part of the answer.

## Never "safe"

No text says "safe", "safely", "safety", "risk-free" or "no risk". A place with no high rating reads "No high ratings on these records." followed by the list of sources checked.
