# Requirements Document

Spec 01: Address to records.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-11-18 | Kiro | First draft. Built from docs/brief.md (spec 01 row), the step 1 answers (water system as source 6, radon zones, NFIP claims by ZIP, fixtures with 16 EXAMPLE AVE), .kiro/steering and docs/sources/verified.md. |
| 0.2 | 2026-11-18 | Kiro | Applies the answers to the 0.1 open questions. NFIP claims: the house comes first, the claims are marked "pending" and fetched later from our own route with ZIP5 in a POST body (01:10.8 to 01:10.11, 01:11.5). Copper and plastic: non-lead, with the recorded word shown (01:7.7). Radon: zone 1 only; zones 2 and 3 still advise testing (01:9.3). Disaster history: a quiet room and a letter fact, never a finding (requirement 5, P01.11). Cache: in memory, capped at 500 entries, oldest out first (01:12.8, P01.17). New requirement 17, the rate limit, with P01.25. Water system wording moved to H9 (01:8.5). ZIP5 dropped from logs (01:16.2, P01.22). |
| 0.3 | 2026-11-18 | Kiro | Applies the answers to the 0.2 open questions. The claims route gets its own per-client limit (01:17.2). The App waits at most 12 seconds for the claims route, then uses the NFIP timeout message and adds nothing later (01:10.12). The client IP is the last `X-Forwarded-For` entry, to be checked on the deployed app in spec 04 (01:17.6). A cap for all clients on one server instance (01:17.4). Fixed rate windows and the named limits table (requirement 17). 01:17.7 rewritten in EARS form. P01.25 extended. Approved. |
| 0.4 | 2026-11-18 | Kiro | Applies the answers to the design 0.1 open questions. The county name (Counties layer `NAME`) joins 01:2.2. New 01:2.8: the scope word follows the last word of the county name, with observed examples; 01:5.8, 01:9.5 and 01:13.6 use it; new property P01.26. The 405 and 500 messages join 01:13.1. Two corrections found while checking county names (docs/sources/verified.md Part 5): the radon layer is queried at the point, not by county FIPS (01:9.1, 01:12.2), because its codes drop the leading zero; and Connecticut's disaster declarations are skipped with a plain message (01:5.9, 01:13.9), because OpenFEMA uses the former counties. Approved, except the two corrections, which awaited review. |
| 0.5 | 2026-11-19 | Kiro | The two corrections in 0.4 are reviewed and accepted: radon by point (01:9.1) and Connecticut disasters skipped (01:5.9, 01:13.9). Both were confirmed against the live APIs. "Carson City" giving "this city" and "District of Columbia" giving "this area" stay as example rows in 01:2.8. No criterion changed. Approved. |
| 0.6 | 2026-11-22 | Kiro | 01:6.12 and P01.8: installation dates also show a year alone and an M/D/YYYY date, each only with a year from 1800 to the current year; "NULL" and the T form give "no date recorded". |
| 0.7 | 2026-11-22 | Kiro | Layout only: title is "# Requirements Document" with the spec name below it, requirement headings read "### Requirement N: Title", each block has "**User Story:**" and a "#### Acceptance Criteria" heading. No id or wording changed. |
| 0.8 | 2026-12-03 | Kiro | Shipping scope for Dec 4, approved by the user on Dec 3, 2026, on the condition that every ghost links to its public source record and nothing is invented. The same records service now runs in two places: on the server (the records and claims routes, for Amplify Hosting) and in the browser (the static site on GitHub Pages). New requirement 18 says what changes in the browser. 01:1.5 and 01:1.6 apply to the server version only. The browser check of every source is in docs/sources/verified.md Part 6. |

## Introduction

Spec 01 turns one typed US address into a record bundle: the place, the records from each public source, a classification of each record as a finding (a future ghost), a quiet room, a letter fact or a failure, a plain template line for each, and a source link for each. Spec 02 draws the bundle. Spec 03 writes the letter and the model text, and runs the number-and-date check on model text.

Spec 01 calls no model. Every line it produces is a template line.

In scope:

- the records route that takes the address and returns the bundle, and the claims route that returns the NFIP letter facts later;
- the eight sources in .kiro/steering/data.md, with timeouts, at most one retry, and the 24-hour in-memory cache;
- the New York lead service line inventory: address-level and street-level matching, and the `sl_category` normalizer;
- a plain message for each failure;
- a per-client rate limit on the records route;
- honesty rules H1 to H9 as they apply to records and template lines.

Out of scope: the drawing (spec 02), model text and the letter (spec 03), the headline number and deployment (spec 04), Superfund sites, inventories other than New York State, a shared or persistent cache, streaming responses, and anything in the product's out-of-scope list.

## Glossary

| Term | Meaning |
|---|---|
| The records service | The records route, the claims route and the code behind them that this spec specifies. |
| Records route | Our own server route that takes an address and returns the record bundle. |
| Claims route | Our own server route that takes ZIP5 in a POST body and returns the NFIP letter facts. |
| App | Our own front end. It calls only the records route and the claims route. |
| Visitor | The person who types the address. |
| Address | The text the visitor types. |
| Matched address | `matchedAddress` from the Census geocoder, for example "1300 PERDIDO ST, NEW ORLEANS, LA, 70112". |
| House part | The first comma-separated part of the matched address, for example "1300 PERDIDO ST". It holds the house number and the street. |
| ZIP5 | The five-digit ZIP code at the end of the matched address. |
| Point | The geocoder's `coordinates.x` (longitude) and `coordinates.y` (latitude). |
| Tract | The 11-digit census tract `GEOID`. |
| County FIPS | `STATE` followed by `COUNTY`, five digits, for example "22071". |
| County name | The Counties layer's `NAME` from the geocoder, for example "Orleans Parish". |
| Scope word | "this county", "this parish", "this borough", "this city" or "this area", from the last word of the county name (01:2.8). |
| Record source | One of sources 2 to 8 in data.md. The geocoder (source 1) is not a record source. |
| Source result | For one record source: exactly one of "answered" (with its records), "failed" (with a failure kind and message) or, for source 8 only, "pending". |
| Failure kind | "timeout", "error" (HTTP error, network error, an ArcGIS `error` body, or a body that does not have the expected shape) or "skipped" (the source was not called, with the reason). |
| Pending | Source 8 has started and has not finished within its 10 second budget at the moment the record bundle is returned. |
| No data | The source answered, but holds nothing for this place, for example no flood zone at the point. No data is an answer, not a failure. |
| Record bundle | The full response for one address: place, every source result, findings, quiet rooms, letter facts and messages. |
| Finding | A record that becomes a ghost in spec 02. The finding kinds are: service line, hazard, flood zone and radon. |
| Quiet room | A record that was checked and did not make a finding. It is shown so the visitor sees what was checked. |
| Letter facts | Records that spec 03 uses in the letter or the water system request: the disaster history, the likely water system and the NFIP claims. |
| Template line | A plain sentence the records service builds from a record without the model. Spec 03 also uses it in place of model text that fails the number-and-date check. |
| Normalized category | The `sl_category` value after the normalizer: "lead", "galvanized requiring replacement", "unknown", "non-lead" or "no service". |
| Letter-folded | A string lowercased with every character that is not a letter a to z removed. For example "Non -Lead" folds to "nonlead". |
| Address-level match | An inventory row whose street_address, after address normalization, equals the house part, and whose zip_code equals ZIP5. |
| Street-level match | An inventory row in the same ZIP5 whose street_address has no house number and, after address normalization, equals the street of the house part. |
| Address normalization | Uppercase; cut at the first ";"; collapse spaces; remove periods; write suffixes and directions in their short USPS forms (AVENUE to AVE, EAST to E). |
| SFHA | A special flood hazard area: a flood zone feature with `SFHA_TF` "T". |
| Likely water system | A community water system whose EPA service area boundary contains the point. |
| Radon zone | `RadonZone` for the county: 1, 2 or 3. Zone 1 has the highest predicted indoor radon levels. |
| Source link | An https URL to the public record or dataset that a finding, quiet room or letter fact came from. |
| Budget | The time allowed: 5 seconds for the geocoder, 5 seconds for each of sources 2 to 7, 9 seconds for the records route as a whole, and 10 seconds for source 8 from the moment it starts. |
| Cache entry | A stored source response, keyed by a SHA-256 hash, kept in server memory for at most 24 hours. |
| Client key | A SHA-256 hash of the client IP and a random salt made at process start. |
| Rate window | A fixed window of `WINDOW_SECONDS` seconds. A client's window starts with that client's first request after its previous window ended. The instance window starts with the first records route request after the previous instance window ended. Windows do not slide. |
| Named limits | The four numbers in the table in requirement 17: `RECORDS_PER_CLIENT`, `CLAIMS_PER_CLIENT`, `RECORDS_PER_INSTANCE` and `WINDOW_SECONDS`. |

Criterion ids are `01:<req>.<n>`. Correctness property ids are `P01.<n>`. Honesty rule ids H1 to H9 refer to .kiro/steering/honesty.md.

## Requirements

### Requirement 1: Address in

**User Story:** as a visitor, I want to type one US address in one field, so that I get its records without an account.

#### Acceptance Criteria

1. WHEN the records route receives a request with an address, THE records service SHALL trim it, collapse runs of white space to one space, and remove control characters before using it.
2. IF the address is empty after 01:1.1, or longer than 200 characters, THEN THE records service SHALL return the message "Please type a US street address, for example 1300 Perdido St, New Orleans, LA 70112." and call no source.
3. IF the request is not a JSON object with one string field `address`, or its body is larger than 2 KB, THEN THE records service SHALL reject it with HTTP status 400 and call no source.
4. THE records service SHALL need no account, key, cookie or login from the visitor.
5. THE records service SHALL make every call to a source from the server. The App SHALL call only the records route and the claims route.
6. THE records route and the claims route SHALL accept the address and ZIP5 only in a POST body, never in a URL or a query string.

### Requirement 2: Place from the Census geocoder

**User Story:** as a visitor, I want the app to find my address and its census tract and county, so that the right records are read.

#### Acceptance Criteria

1. WHEN an address passes requirement 1, THE records service SHALL call the Census geocoder with the parameters in data.md, source 1.
2. WHEN the geocoder returns at least one match, THE records service SHALL take, from the first match, the matched address, the point, the tract, `STATE`, `COUNTY` and `TRACT`, and the Counties layer's `NAME`, and SHALL derive the house part, ZIP5, the county FIPS and the scope word.
3. WHEN the geocoder returns a match, THE record bundle SHALL include the matched address, so the visitor can see which address was read.
4. IF the geocoder returns no match, THEN THE records service SHALL return the message for "geocoder, no data" in requirement 13 and call no record source.
5. IF the geocoder times out or fails, THEN THE records service SHALL return the matching geocoder message in requirement 13 and call no record source.
6. IF the matched address has no ZIP5, THEN THE records service SHALL mark the New York inventory and the NFIP claims as skipped, with the message in 01:13.3, and still call the other record sources.
7. THE records service SHALL NOT guess a place. It SHALL NOT use a partial match, a ZIP centroid or a city centroid in place of a geocoder match.
8. THE records service SHALL derive the scope word from the last word of the Counties layer's `NAME`, compared without regard to letter case: "County" gives "this county", "Parish" gives "this parish", "Borough" gives "this borough", "city" gives "this city", and any other last word, or a missing `NAME`, gives "this area". Observed examples (docs/sources/verified.md Part 5):

   | NAME | Scope word |
   |---|---|
   | Erie County | this county |
   | Orleans Parish | this parish |
   | Fairbanks North Star Borough | this borough |
   | Juneau City and Borough | this borough |
   | Richmond city | this city |
   | Carson City | this city |
   | Anchorage Municipality | this area |
   | Bethel Census Area | this area |
   | San Juan Municipio | this area |
   | District of Columbia | this area |
   | Capitol Planning Region | this area |

### Requirement 3: Flood zone at the point (source 2)

**User Story:** as a visitor, I want to know whether this point is in a special flood hazard area, so that I know whether flood insurance is required for a federally backed mortgage.

#### Acceptance Criteria

1. WHEN the place is known, THE records service SHALL query NFHL layer 28 at the point with the parameters in data.md, source 2.
2. THE records service SHALL request only `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF` and `DFIRM_ID`. It SHALL NOT request or show an effective date from this layer.
3. IF the response body holds an `error` object, THEN THE records service SHALL treat the source as failed with kind "error", even when the HTTP status is 200.
4. WHEN at least one feature has `SFHA_TF` "T", THE records service SHALL make one flood zone finding and set the flag `floodInsuranceStatement` to true (H7).
5. WHEN features are returned and none has `SFHA_TF` "T", THE records service SHALL make a flood zone quiet room showing `FLD_ZONE` and `ZONE_SUBTY` as recorded, and SHALL set `floodInsuranceStatement` to false (H7).
6. WHEN no feature is returned, THE records service SHALL make a flood zone quiet room with the "no data" line from requirement 13 and set `floodInsuranceStatement` to false.
7. WHEN more than one feature is returned, THE records service SHALL keep every distinct `FLD_ZONE` and `ZONE_SUBTY` pair in the record.
8. THE flood zone template line MAY say "this address" or "this point", because the zone is read at the point (H1).

### Requirement 4: Hazard ratings for the tract (source 3)

**User Story:** as a visitor, I want to see which natural hazards are rated high for this tract, and which were checked and are not, so that I know what was looked at.

#### Acceptance Criteria

1. WHEN the place is known, THE records service SHALL query the National Risk Index tract layer for the tract with the fields in data.md, source 3.
2. WHEN the tract feature is returned, THE records service SHALL read `NRI_VER`, `RISK_RATNG` and all 18 `_RISKR` fields.
3. WHEN a hazard's rating is "Very High" or "Relatively High", THE records service SHALL make one hazard finding for it.
4. WHEN a hazard's rating is any other value, including "Not Applicable", "No Rating", "Insufficient Data", blank or a value not seen before, THE records service SHALL make a hazard quiet room that shows the rating as recorded.
5. THE records service SHALL account for each of the 18 hazards exactly once, as a finding or a quiet room.
6. THE hazard template lines SHALL say "this tract" or "this census tract", and SHALL NOT contain the building phrases banned in H1.
7. IF no feature is returned for the tract, THEN THE records service SHALL return the "no data" message for the risk index and make no hazard finding.
8. IF the response body holds an `error` object, THEN THE records service SHALL treat the source as failed with kind "error".

### Requirement 5: Disaster history for the county (source 4)

**User Story:** as a visitor, I want to know how many federal disasters were declared for this county and which was the most recent, so that I can ask the seller about them.

#### Acceptance Criteria

1. WHEN the place is known, THE records service SHALL query OpenFEMA Disaster Declarations Summaries for the county with the parameters in data.md, source 4, and page with `$skip` until every row in `metadata.count` is read or the budget ends.
2. THE records service SHALL count distinct `disasterNumber` values, not rows.
3. THE records service SHALL NOT make a finding from the disaster history, whatever the count. (There is no sourced threshold, and nearly every county has a declaration.)
4. WHEN at least one declaration is found, THE records service SHALL make one disaster history quiet room showing the distinct count, and the `declarationDate` and `declarationTitle` of the most recent declaration.
5. WHEN at least one declaration is found, THE records service SHALL make one disaster history letter fact with the distinct count, the count by `incidentType`, and the full list of distinct disasters with their number, type, title and declaration date.
6. WHEN no declaration is found, THE records service SHALL make a disaster history quiet room with the "no data" line from requirement 13, and no letter fact.
7. IF the budget ends before every row is read, THEN THE records service SHALL mark the quiet room and the letter fact as partial, and SHALL word the count as "at least <n>".
8. THE disaster history template lines SHALL use the scope word from 01:2.8 (H1).
9. WHEN the geocoder's `STATE` is "09" (Connecticut), THE records service SHALL mark the disaster declarations as skipped, with the message in 01:13.9, because OpenFEMA files Connecticut declarations under the former counties and the geocoder gives the planning regions (docs/sources/verified.md Part 5).

### Requirement 6: New York lead service line inventory (source 5)

**User Story:** as a New York visitor, I want to know what the water system recorded for the service line at this address, so that I know whether to ask for a replacement and a water test.

#### Acceptance Criteria

1. WHEN the geocoder's `STATE` is "36" and ZIP5 is known, THE records service SHALL query the New York inventory for rows in ZIP5 that can be an address-level or a street-level match.
2. WHEN the geocoder's `STATE` is not "36", THE records service SHALL mark the inventory as skipped, with the message in 01:13.2.
3. THE records service SHALL put every value taken from the address into a SoQL query only as a single-quoted string literal, with each single quote doubled.
4. THE records service SHALL keep only rows that are an address-level or a street-level match, and SHALL drop every other row before caching or returning the result.
5. WHEN at least one address-level match exists, THE records service SHALL use only the address-level matches and SHALL ignore street-level matches.
6. WHEN no address-level match exists and at least one street-level match exists, THE records service SHALL use the street-level matches and mark the result "street-level" (H3).
7. WHEN more than one row is used, THE records service SHALL report the most serious normalized category, in the order lead, galvanized requiring replacement, unknown, non-lead, no service, and SHALL report how many rows were used.
8. WHEN the reported category is lead, galvanized requiring replacement or unknown, THE records service SHALL make one service line finding.
9. WHEN the reported category is non-lead or no service, THE records service SHALL make a service line quiet room showing the category as normalized and the `sl_category` as recorded.
10. WHEN no row matches, THE records service SHALL make a service line quiet room with the "no data" line for the inventory.
11. THE records service SHALL keep, for each row used: `locality`, `street_address` as recorded, `zip_code`, `current_public_side_sl`, `customer_sl_material`, `public_sl_installation_or`, `customer_sl_installation`, `sl_category` as recorded, the normalized category, `building_type` and `note`.
12. THE records service SHALL show each installation date in one of these forms, each only when its year is from 1800 to the current year:
    - a calendar date written YYYY-MM-DD, as written;
    - a calendar date written M/D/YYYY, with one or two digits for the month and the day, as that date in YYYY-MM-DD form, for example "3/4/1950" shows as "1950-03-04";
    - four digits that are a year, as that year, for example "1950".

    WHEN an installation date is "0", blank, a timestamp such as "1950-01-01T00:00:00.000", a date or year outside that range, or any other text, including "NULL", THE records service SHALL show "no date recorded", and SHALL NOT show "0" or treat it as a year.
13. WHEN the reported category is unknown, THE template line SHALL say the water system "has not yet identified" the line's material, and SHALL NOT call the line lead, non-lead, lead-free or safe (H2).
14. WHEN the result is street-level, THE template line SHALL say the record is for "this street", SHALL say it may not be the line for this address, and SHALL NOT contain "your" or the visitor's house number (H3).
15. THE source panel record for the inventory SHALL include the dataset's last update date, Oct 6, 2026 at the time of writing, read from the dataset's metadata or from configuration.

### Requirement 7: Service line category normalizer

**User Story:** as the builder, I want every `sl_category` spelling mapped to one of five categories, conservatively, so that a messy row is never shown as non-lead.

#### Acceptance Criteria

1. THE normalizer SHALL map every input, including a missing value, to exactly one normalized category.
2. THE normalizer SHALL compare letter-folded values.
3. THE normalizer SHALL map these letter-folded values as follows, and nothing else:

   | Letter-folded value | Normalized category | Observed spellings (docs/sources/verified.md) |
   |---|---|---|
   | lead, leads | lead | "Lead", "lead", "leads" |
   | gslrr, grr, galvanizedrequiringreplacement | galvanized requiring replacement | "GSLRR" |
   | unknown, unknownsl, unknownleadstatusunknown | unknown | "Unknown", "unknown", "UNKNOWN-SL", "unknown SL", "Unknown - Lead Status Unknown", "un?known" |
   | nonlead | non-lead | "Non-Lead", "non lead", "Non-lead", "non-Lead", "Non lead", "non-lead", "Non -Lead" |
   | copper, plastic | non-lead | "copper", "Copper", "plastic" |
   | noservice, noserv, ns | no service | "no service", "no serv.", "no.serv.", "n.s." |

4. THE normalizer SHALL map a missing value, a blank value, a spreadsheet error such as "Err:508" or "#REF!", and every value not in the table to unknown.
5. THE normalizer SHALL map all 27 values observed on Nov 18, 2026 as the table says. The test SHALL list each observed spelling verbatim.
6. THE record SHALL keep `sl_category` exactly as recorded beside the normalized category.
7. WHEN the letter-folded value is "copper" or "plastic", THE template line SHALL give the recorded `sl_category` word for word, for example "recorded as copper", so the visitor sees what the system named.

### Requirement 8: Water system that likely serves the address (source 6)

**User Story:** as a visitor with a lead or unknown service line, I want the name of the water system to write to, so that I can ask it for the verified material, the replacement schedule and a water test.

#### Acceptance Criteria

1. WHEN the place is known, THE records service SHALL query the EPA community water system boundary layer at the point with the parameters in data.md, source 6.
2. WHEN one feature is returned, THE records service SHALL make a likely water system letter fact with `PWSID`, `PWS_Name`, `Symbology_Field`, `Data_Provider_Type`, `Population_Served_Count` and `Detailed_Facility_Report`.
3. WHEN more than one feature is returned, THE records service SHALL list every system and SHALL NOT pick one.
4. WHEN no feature is returned, THE records service SHALL record "no water system found" with the "no data" line from requirement 13.
5. EVERY template line about the water system SHALL follow H9.
6. WHEN `Symbology_Field` is "Modeled", THE record SHALL say the boundary was modeled by EPA.
7. IF no likely water system is known, because none was found or the source failed, and a service line finding exists, THEN THE letter facts SHALL give the inventory row's `locality` and the line "The inventory does not name the water system."

### Requirement 9: Radon zone for the county (source 7)

**User Story:** as a visitor, I want to know the county's EPA radon zone, so that I know whether to ask for a radon test.

#### Acceptance Criteria

1. WHEN the place is known, THE records service SHALL query the EPA radon zone layer at the point with the parameters in data.md, source 7. (A query by county FIPS fails for states whose code starts with 0 and for Connecticut's planning regions, docs/sources/verified.md Part 5.)
2. WHEN `RadonZone` is 1, THE records service SHALL make one radon finding.
3. WHEN `RadonZone` is 2 or 3, THE records service SHALL make a radon quiet room that shows the zone. Its line SHALL still say EPA advises testing every home for radon.
4. IF no feature is returned, or `RadonZone` is not 1, 2 or 3, THEN THE records service SHALL make a radon quiet room with the "no data" line for the radon map.
5. EVERY radon template line SHALL use the scope word from 01:2.8, SHALL say the zone is EPA's prediction for that county or area, and SHALL say EPA advises testing every home for radon (H1).

### Requirement 10: NFIP flood insurance claims by ZIP code (source 8)

**User Story:** as a visitor, I want to know how many flood insurance claims were made in this ZIP code and in which years, so that the letter can ask the seller about flood history, without waiting for it before the house appears.

#### Acceptance Criteria

1. WHEN ZIP5 is known, THE records service SHALL query OpenFEMA NFIP Redacted Claims v3 with the parameters in data.md, source 8, paging with `$skip` until a page holds fewer than 1000 rows or the source's budget ends.
2. THE records service SHALL take only `metadata.count` and `yearOfLoss`. It SHALL NOT request, keep or return any other claim field.
3. WHEN every row is read, THE letter facts SHALL hold the count, the sorted list of distinct years of loss, and the number of claims in each year.
4. IF the budget ends before every row is read, THEN THE letter facts SHALL hold the count from `metadata.count`, mark the years as incomplete, and SHALL NOT give a year list or a year range.
5. WHEN the count is 0, THE letter facts SHALL hold the "no data" line for NFIP claims.
6. THE NFIP template line SHALL say "in this ZIP code" and SHALL NOT refer to any one building (H1).
7. THE NFIP claims SHALL make no finding and no quiet room. They are letter facts only.
8. THE records route SHALL start source 8 at the same time as sources 2 to 7, and SHALL cache its result under the ZIP5 key in 01:12.2 when it finishes, whether or not the record bundle has already been returned.
9. WHEN the records route returns the record bundle before source 8 has finished, THE record bundle SHALL mark the NFIP letter facts "pending".
10. WHEN the claims route receives ZIP5 in a POST body, THE records service SHALL return the NFIP letter facts from the cache if an entry exists; otherwise wait for a source 8 call already running for that ZIP5, up to the rest of its 10 second budget; otherwise start source 8 for that ZIP5 with a new 10 second budget.
11. IF the claims route receives a body that is not a JSON object with one string field `zip5` of exactly five digits, THEN THE records service SHALL reject it with HTTP status 400 and call no source.
12. WHEN the record bundle marks the NFIP letter facts "pending", THE App SHALL wait at most 12 seconds for the claims route. IF the claims route has not answered by then, THEN THE App SHALL use the NFIP timeout message from 01:13.1 in the letter, and SHALL NOT add the claims later, even if the claims route answers afterwards.

### Requirement 11: Order, timeouts and retries

**User Story:** as the judge, I want an answer in under ten seconds, so that the first visit works.

#### Acceptance Criteria

1. THE records service SHALL call the geocoder first, and SHALL start record sources 2 to 8 in parallel once the place is known.
2. THE records service SHALL stop waiting for the geocoder after 5 seconds.
3. THE records service SHALL stop waiting for each of sources 2 to 7 after 5 seconds, or when 9 seconds have passed since the request arrived, whichever comes first.
4. THE records service SHALL stop a source 8 call 10 seconds after it started, and SHALL record it as a timeout.
5. WHEN sources 2 to 7 all have a result, THE records route SHALL return the record bundle without waiting for source 8 (01:10.9).
6. WHEN a source call fails with a network error or HTTP status 5xx, and at least 1.5 seconds remain in that source's budget, THE records service SHALL retry it once. It SHALL NOT retry any call more than once.
7. THE records service SHALL send a descriptive `User-Agent` header with the app name on every call.
8. WHEN one record source fails, THE records service SHALL still return every other source result.
9. THE record bundle SHALL hold exactly one source result for each of sources 2 to 8.

### Requirement 12: 24-hour cache

**User Story:** as the builder, I want repeat lookups to be fast and light on the public APIs, without keeping any address longer than a day.

#### Acceptance Criteria

1. THE records service SHALL cache each answered source response for at most 24 hours from the time it was fetched.
2. THE records service SHALL key each cache entry by a SHA-256 hash of the source name and the value the call depends on: the normalized address for the geocoder; the point for sources 2, 6 and 7; the tract for source 3; the county FIPS for source 4; the house part and ZIP5 for source 5; and ZIP5 for source 8.
3. THE records service SHALL NOT store an address, a house part, a matched address, ZIP5 or a point in plain text in any cache key or file name.
4. THE records service SHALL NOT cache a failed source result.
5. WHEN a cache entry is 24 hours old or older, THE records service SHALL NOT serve it, and SHALL delete it no later than the next cache access.
6. THE record bundle SHALL show, for each source result, the time the record was fetched from the source.
7. THE records service SHALL keep the cache in server memory and SHALL NOT write it to disk or to a shared or cloud store.
8. THE cache SHALL hold at most 500 entries. WHEN an entry is added to a full cache, THE records service SHALL first remove the oldest entry by fetch time.

### Requirement 13: A plain message for each failure

**User Story:** as a visitor, I want to know which source did not answer and what still worked, so that I trust what is shown.

#### Acceptance Criteria

1. THE records service SHALL use exactly these messages:

   | Source | Timeout | Error | No data |
   |---|---|---|---|
   | Geocoder | "The Census address service did not answer in time. No records were read. Please try again." | "The Census address service sent an error. No records were read. Please try again." | "We could not find that address in the Census address list. Check the spelling, or add the city, state and ZIP code. No records were read." |
   | Flood zone | "The FEMA flood map did not answer in time." | "The FEMA flood map sent an error." | "The FEMA flood map has no flood zone for this point." |
   | Risk index | "The FEMA National Risk Index did not answer in time." | "The FEMA National Risk Index sent an error." | "The FEMA National Risk Index has no ratings for this census tract." |
   | Disasters | "The FEMA disaster declarations list did not answer in time." | "The FEMA disaster declarations list sent an error." | "FEMA lists no federal disaster declarations for this county." |
   | NY inventory | "The New York lead service line inventory did not answer in time." | "The New York lead service line inventory sent an error." | "The New York lead service line inventory has no record for this address or its street." |
   | Water system | "The EPA water system map did not answer in time." | "The EPA water system map sent an error." | "The EPA water system map shows no community water system at this point. The address may use a private well, or a system EPA has not mapped." |
   | Radon | "The EPA radon zone map did not answer in time." | "The EPA radon zone map sent an error." | "The EPA radon zone map has no zone for this county." |
   | NFIP claims | "The FEMA flood insurance claims list did not answer in time." | "The FEMA flood insurance claims list sent an error." | "FEMA lists no flood insurance claims in this ZIP code." |

   The two routes also use these messages:

   | Case | HTTP status | Message |
   |---|---|---|
   | A request that is not POST | 405 | "Please use the address form." |
   | An unexpected server error | 500 | "The records could not be read. Please try again." |

2. THE skipped message for the inventory outside New York SHALL be "This app reads a lead service line inventory only for New York State addresses."
3. THE skipped message for a missing ZIP5 SHALL be "The matched address has no ZIP code, so this record was not read."
4. THE pending line for the NFIP letter facts SHALL be "The FEMA flood insurance claims for this ZIP code are still loading."
5. WHEN a record source fails and at least one other record source answered, THE records service SHALL add "The other records are below." after the failure message.
6. THE messages that say "this county" in 01:13.1 SHALL use the scope word from 01:2.8 instead.
7. EVERY message SHALL follow copy.md: no emoji, no em or en dash, no exclamation mark, and none of the words banned in H4.
8. THE records service SHALL NOT show a stack trace, an HTTP body or a source's own error text to the visitor.
9. THE skipped message for disaster declarations in Connecticut (01:5.9) SHALL be "FEMA's disaster list uses Connecticut's former counties, which do not match the Census planning regions, so this record was not read."

### Requirement 14: Source links and versions (H6)

**User Story:** as a visitor, I want every record to link to its source, so that I can check it myself.

#### Acceptance Criteria

1. EVERY finding, quiet room and letter fact SHALL carry a non-empty https source link.
2. THE source link SHALL point to the record itself where the source allows it (for ArcGIS and Socrata sources, the exact query URL with `f=json` or the `.json` resource), and otherwise to the dataset's public page.
3. EVERY finding, quiet room and letter fact SHALL carry the dataset version or update date where the source gives one: `NRI_VER` for the risk index, the inventory's update date for source 5, and the ECHO `Detailed_Facility_Report` link for source 6.
4. THE record bundle SHALL include a list of every source checked, with its result: answered, no data, failed, skipped or pending (H4).

### Requirement 15: Template lines and honesty

**User Story:** as a visitor, I want every line to say only what the record says, at the right scope, so that I am not misled.

#### Acceptance Criteria

1. THE records service SHALL build one template line for each finding, quiet room and letter fact, without the model.
2. EVERY number and every date in a template line SHALL appear in the record it was built from, after the normalization in H5 (thousands separators removed, dates reduced to ISO form).
3. NO template line or message SHALL contain "safe", "safely", "safety", "risk-free" or "no risk", in any letter case (H4).
4. NO template line built from the risk index, disasters, radon, the water system or NFIP claims SHALL contain "your house", "your home", "your building", "this house", "this home" or "this building", in any letter case (H1).
5. WHEN the record bundle has no finding, THE record bundle SHALL hold the line "No high ratings on these records." followed by the list in 01:14.4 (H4).
6. THE record bundle SHALL keep every raw value it shows, so that spec 03 can check model text against the records (H5).
7. THE record bundle SHALL hold the flag `floodInsuranceStatement`, true if and only if the point is in an SFHA (H7).

### Requirement 16: Privacy and logs (H8)

**User Story:** as a visitor, I want my address not to be kept, so that looking up a home leaves no trail.

#### Acceptance Criteria

1. THE records service SHALL NOT write the address, the house part, the matched address, ZIP5, a ZIP+4, the point, the client IP or the client key to any log, metric, error report, the evidence log or any storage other than the cache and the rate limit table in requirement 17. (The rate limit table holds client keys, never IPs.)
2. THE records service MAY log, for each call, only: the source name, the result kind, the HTTP status, the duration, the tract and the county FIPS.
3. WHEN a source call fails, THE log line SHALL NOT include the request URL, because it holds the point, ZIP5 or the address.
4. THE records service SHALL need no account and SHALL set no cookie.
5. THE recorded fixtures SHALL hold no street address other than 1300 Perdido St and the placeholder street EXAMPLE, and New York rows SHALL use 16 EXAMPLE AVE in place of the real house number and street, with the row's coordinates replaced.

### Requirement 17: Rate limits on the records route and the claims route

**User Story:** as the builder, I want each client, and each server instance as a whole, limited to a few lookups a minute, so that our routes cannot be used to flood the federal APIs.

The named limits live in one place in the code, and every criterion below refers to them by name:

| Name | Value | Meaning |
|---|---|---|
| `RECORDS_PER_CLIENT` | 10 | Records route requests one client key may make in one rate window. |
| `CLAIMS_PER_CLIENT` | 10 | Claims route requests one client key may make in one rate window. |
| `RECORDS_PER_INSTANCE` | 120 | Records route requests one server instance accepts from all clients together in one instance window. |
| `WINDOW_SECONDS` | 60 | The length of every rate window. |

#### Acceptance Criteria

1. THE records route SHALL serve at most `RECORDS_PER_CLIENT` requests per client key in one rate window.
2. THE claims route SHALL serve at most `CLAIMS_PER_CLIENT` requests per client key in one rate window. The claims window SHALL be kept apart from the records window, with the same client key.
3. WHEN a client is over a per-client limit, THE route SHALL return HTTP status 429, call no source, and show "Too many lookups from this connection. Please try again in <n> seconds."
4. WHEN the client is within its limit and the instance has served `RECORDS_PER_INSTANCE` records route requests in the current instance window, THE records route SHALL return HTTP status 429, call no source, and show "This app has had too many lookups in the last minute. Please try again in <n> seconds."
5. IN the messages of 01:17.3 and 01:17.4, <n> SHALL be the whole number of seconds, rounded up, until the window that caused the refusal ends, and at least 1.
6. THE records service SHALL take the client IP from the last entry of the `X-Forwarded-For` header. IF the header is missing or its last entry is empty, THEN THE records service SHALL use the fixed text "no-forwarded-for" in place of the IP, so all such requests share one window. (Amazon CloudFront appends the viewer address as the last entry; Amplify Hosting does not document its own hop. Check on the deployed app in spec 04. See docs/sources/verified.md.)
7. WHEN the route refuses a request for being over a limit, THE route SHALL still count that request in the client's window and, for the records route, in the instance window.
8. THE records service SHALL make the client key from a SHA-256 hash of the client IP and a random salt of at least 16 bytes, made once at process start and never stored or logged.
9. THE records service SHALL hold client keys and counts in server memory only, and SHALL delete each key when its rate window ends, no later than the next access to the rate limit table.
10. THE records service SHALL NOT write the client IP or the client key to any log or error report (H8).

### Requirement 18: The records service in the browser (static site)

**User Story:** as a judge, I want to open one public link and type an address, so that I see the house without anyone running a server.

#### Acceptance Criteria

1. THE records service SHALL run unchanged in a browser: the same source clients, normalizers, classification, template lines, honesty gate and cache. Only the HTTP client and the clock are swapped.
2. IN the browser, THE records service SHALL call each source directly from the page, with no proxy, as docs/sources/verified.md Part 6 found possible. 01:1.5 and 01:1.6 apply only to the server version.
3. IN the browser, THE records service SHALL read the Census geocoder with `format=jsonp` and a callback name made for that one request, and SHALL accept only a reply that calls that name with an object. Every other source SHALL be read with `fetch` and no credentials.
4. IN the browser, THE cache SHALL live in the page's memory only, with the same keys, 24-hour age limit and 500-entry cap as requirement 12. It SHALL be gone when the page is closed.
5. IN the browser, THE rate limits of requirement 17 do not apply, because no server of ours is called. Each source applies its own limits.
6. THE page SHALL say, before the first lookup, that in this version the visitor's browser asks each public source directly, so each source sees the query and the visitor's network address.
7. THE browser version SHALL keep no address, ZIP code or point in storage, cookies, the URL or logs. It SHALL write no log line.
8. THE browser version SHALL use the same messages as requirement 13 when a source fails, including a source that the browser cannot reach.
## Correctness properties

Each property is a fast-check property test named `P01.<n>: ...`. Tests read recorded fixtures, use fake clients and a fake clock, and never call the network.

| Id | Property | Criteria |
|---|---|---|
| P01.1 | For any string or missing value, the normalizer returns exactly one of the five normalized categories. | 01:7.1 |
| P01.2 | For any spelling in the table of 01:7.3, any change of letter case and any insertion of spaces, digits or punctuation gives the same normalized category. | 01:7.2, 01:7.3 |
| P01.3 | For any input whose letter-folded form is not "nonlead", "copper" or "plastic", the normalizer never returns non-lead. For any input whose letter-folded form is not "noservice", "noserv" or "ns", it never returns no service. | 01:7.3, 01:7.4 |
| P01.4 | Normalizing a normalized category's own label returns that category (idempotence). | 01:7.1 |
| P01.5 | For any house number, street and suffix, address normalization makes an address-level match insensitive to letter case, spacing, periods, suffix spelling (AVE or AVENUE), direction spelling (E or EAST) and a ";"-suffix with the town. | 01:6.4 |
| P01.6 | For any two different house numbers on the same street, a row for one is never an address-level match for the other, and a row with a house number is never a street-level match. | 01:6.4, 01:6.6, H3 |
| P01.7 | For any set of matched rows, street-level rows are used only when no address-level row exists, and the reported category is the most serious one, whatever the row order. | 01:6.5, 01:6.6, 01:6.7 |
| P01.8 | For any installation date value, the result is the YYYY-MM-DD date as written, the M/D/YYYY date written as YYYY-MM-DD, the year, or "no date recorded", each form only with a year from 1800 to the current year, and it is never "0". | 01:6.12 |
| P01.9 | For any address text, every SoQL query built from it holds that text only inside quoted literals, and parsing the literal back gives the original text. | 01:6.3 |
| P01.10 | For any assignment of ratings to the 18 hazards, each hazard appears exactly once, and it is a finding if and only if its rating is "Very High" or "Relatively High". | 01:4.3, 01:4.4, 01:4.5 |
| P01.11 | For any list of declaration rows, with duplicates and in any order: the distinct count equals the number of distinct `disasterNumber` values; the counts by type sum to it; the quiet room shows the date and title of the row with the latest `declarationDate`; and no disaster history finding is ever made. | 01:5.2 to 01:5.6 |
| P01.12 | For any set of flood zone features, `floodInsuranceStatement` is true if and only if some feature has `SFHA_TF` "T", and a flood zone finding exists if and only if it is true. | 01:3.4, 01:3.5, 01:3.6, H7 |
| P01.13 | For any `RadonZone` value, 1 makes a finding, 2 and 3 make a quiet room showing the zone, and anything else makes the "no data" quiet room. Every radon line, finding or quiet room, says EPA advises testing every home. | 01:9.2 to 01:9.5 |
| P01.14 | For any list of `yearOfLoss` values read in full, the year list is sorted and distinct, and the counts by year sum to the number of rows read. When fewer rows were read than `metadata.count`, no year list or range is given. | 01:10.3, 01:10.4 |
| P01.15 | For any number of water system features (0, 1 or more), the letter fact lists every system and never picks one, and every template line about it follows H9. | 01:8.2 to 01:8.5, H9 |
| P01.16 | For any latency and outcome for each source, on a fake clock: the bundle holds exactly one source result per record source; no source of 2 to 7 is waited on past its 5 second limit or the 9 second total; the bundle is returned without waiting for source 8; no source 8 call runs past 10 seconds; and no call is made more than twice. | 01:11.2 to 01:11.6, 01:11.9 |
| P01.17 | For any sequence of requests and times on a fake clock: a cache entry is served if and only if it is younger than 24 hours; a failed result is never cached; no cache key contains the address, the house part, ZIP5 or the point as text; the cache never holds more than 500 entries; and when it is full, the entry removed is the one with the oldest fetch time. | 01:12.1 to 01:12.5, 01:12.8 |
| P01.18 | For any record bundle built from any combination of source results, every template line and message is free of the H4 banned words, of emoji and of em and en dashes. Lines built from the risk index, disasters, radon, the water system and NFIP claims are also free of the H1 building phrases. | 01:13.7, 01:15.3, 01:15.4, H1, H4 |
| P01.19 | For any service line result, an unknown category gives a line containing "has not yet identified" and none of "safe", "lead-free" or "non-lead"; a street-level result gives a line containing "this street" and neither "your" nor the house number; and a "copper" or "plastic" row gives a line containing its recorded `sl_category` word for word. | 01:6.13, 01:6.14, 01:7.7, H2, H3 |
| P01.20 | For any records, every number and every date in every template line appears in the record that line was built from, after H5 normalization. | 01:15.2, H5 |
| P01.21 | For any record bundle, every finding, quiet room and letter fact has a non-empty https source link, and the checked list names every record source exactly once. | 01:14.1, 01:14.4, H6 |
| P01.22 | For any address, any client IP and any combination of source outcomes, the captured log output contains no part of the address, the house part, the matched address, ZIP5, the point, the client IP or the client key. Each log line holds only the fields in 01:16.2. | 01:16.1 to 01:16.3, 01:17.10, H8 |
| P01.23 | For any record bundle with no finding, the bundle holds "No high ratings on these records." followed by the checked list. | 01:15.5, H4 |
| P01.24 | For any timing of source 8 on a fake clock, the record bundle either holds the final NFIP letter facts or marks them "pending"; for a pending bundle, a claims route request with the same ZIP5 returns the same result source 8 produced, or a timeout no later than 10 seconds after source 8 started, and makes no second source 8 call while one is running for that ZIP5; and for any claims route answer time, the App's letter holds the claims if the answer came within 12 seconds and the NFIP timeout message otherwise, and never changes afterwards. | 01:10.8 to 01:10.10, 01:10.12, 01:11.4, 01:11.5 |
| P01.25 | For any sequence of records route and claims route requests from any set of client IPs, at any times on a fake clock: no client key gets more than `RECORDS_PER_CLIENT` records requests or `CLAIMS_PER_CLIENT` claims requests served in one fixed window; the instance never serves more than `RECORDS_PER_INSTANCE` records requests in one instance window; a refused request calls no source, carries the per-client message when its client is over and the instance message otherwise, and its <n> equals the time left in the window that refused it, rounded up and at least 1; refused requests count toward the windows; each window lasts exactly `WINDOW_SECONDS` from its first request and does not slide; the client IP is the last `X-Forwarded-For` entry, or "no-forwarded-for" when there is none; and no key is held after its window ends. | 01:17.1 to 01:17.7, 01:17.9 |
| P01.26 | For any county name, the scope word is "this county", "this parish", "this borough" or "this city" exactly when the last word, in any letter case, is "County", "Parish", "Borough" or "City", and "this area" otherwise, including for a missing or empty name; and every disaster and radon line and every message that names the county for that place uses that scope word and no other. | 01:2.8, 01:5.8, 01:9.5, 01:13.6 |
| P01.27 | For any string, `cleanValue` returns text with no Unicode dash other than U+002D and no format character (category Cf). Added with task 4.4 on Nov 26, 2026, and listed here on Dec 3. | 01:13.7, 01:15.3 |
| P01.28 | For any reply to a geocoder script call, the browser client accepts it only when it calls the callback name made for that request with an object, and for any other reply, or none by the budget, it gives a failure; the callback and its script tag are gone afterwards. | 01:18.3 |

Example tests, named `01:<req>.<n> ...`, cover the rest. The ones that must exist:

- 01:7.5, the 27 observed spellings, verbatim;
- 01:7.7, a "copper" row whose line reads "recorded as copper";
- 01:4.2 and 01:4.3, the Perdido St tract fixture: hurricane Very High; inland flooding, hail, lightning and cold wave Relatively High; the other 13 hazards quiet;
- 01:3.5, the Perdido St flood fixture: zone X, "AREA WITH REDUCED FLOOD RISK DUE TO LEVEE", no finding, `floodInsuranceStatement` false;
- 01:5.3 and 01:5.4, the Orleans Parish declarations fixture: a quiet room worded "this parish" and no finding;
- 01:2.8, each row of its example table;
- 01:5.9, a Connecticut place: disasters skipped with the 01:13.9 message, no source 4 call;
- 01:13.1, the 405 and 500 route messages;
- 01:6.8 and 01:6.12, a 16 EXAMPLE AVE lead row with `customer_sl_installation` "0";
- 01:6.6 and 01:6.14, an EXAMPLE AVE street-level row;
- 01:9.3, a zone 3 county whose quiet room still advises testing;
- 01:10.11, a claims route body with a ZIP+4, rejected with 400;
- 01:13.1, each message in the table;
- 01:17.3, the eleventh records lookup from one client in a window, with its message;
- 01:17.4, the 121st records lookup on one instance in a window, from many clients, with its message;
- 01:10.12, a claims route answer at 12.5 seconds that the App ignores;
- 01:3.3, an ArcGIS HTTP 200 response with an `error` body.

## Decisions from earlier open questions

- Several server instances: a claims request that reaches another instance may start a new source 8 call, so the claims can take about 20 seconds in the worst case. This is accepted, because the house is already shown, and 01:10.12 caps the App's wait at 12 seconds.
- Client IP: a forgeable key is accepted, because the limits are for load, not security (01:17.6).

Open questions for the design are at the end of design.md.
