# Spec 01: Address to records. Requirements

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-11-18 | Kiro | First draft. Built from docs/brief.md (spec 01 row), the step 1 answers (water system as source 6, radon zones, NFIP claims by ZIP, fixtures with 16 EXAMPLE AVE), .kiro/steering and docs/sources/verified.md. Not yet reviewed. |

## Introduction

Spec 01 turns one typed US address into a record bundle: the place, the records from each public source, a classification of each record as a finding (a future ghost), a quiet room or a failure, a plain template line for each, and a source link for each. Spec 02 draws the bundle. Spec 03 writes the letter and the model text, and runs the number-and-date check on model text.

Spec 01 calls no model. Every line it produces is a template line.

In scope:

- the server route that takes the address and returns the bundle;
- the eight sources in .kiro/steering/data.md, with timeouts, at most one retry, and the 24-hour cache;
- the New York lead service line inventory: address-level and street-level matching, and the `sl_category` normalizer;
- a plain message for each failure;
- honesty rules H1 to H8 as they apply to records and template lines.

Out of scope: the drawing (spec 02), model text and the letter (spec 03), the headline number and deployment (spec 04), Superfund sites, inventories other than New York State, and anything in the product's out-of-scope list.

## Glossary

| Term | Meaning |
|---|---|
| The records service | The server route handler and the code behind it that this spec specifies. |
| Visitor | The person who types the address. |
| Address | The text the visitor types. |
| Matched address | `matchedAddress` from the Census geocoder, for example "1300 PERDIDO ST, NEW ORLEANS, LA, 70112". |
| House part | The first comma-separated part of the matched address, for example "1300 PERDIDO ST". It holds the house number and the street. |
| ZIP5 | The five-digit ZIP code at the end of the matched address. |
| Point | The geocoder's `coordinates.x` (longitude) and `coordinates.y` (latitude). |
| Tract | The 11-digit census tract `GEOID`. |
| County FIPS | `STATE` followed by `COUNTY`, five digits, for example "22071". |
| Record source | One of sources 2 to 8 in data.md. The geocoder (source 1) is not a record source. |
| Source result | For one record source: exactly one of "answered" (with its records) or "failed" (with a failure kind and message). |
| Failure kind | "timeout", "error" (HTTP error, network error, an ArcGIS `error` body, or a body that does not have the expected shape) or "skipped" (the source was not called, with the reason). |
| No data | The source answered, but holds nothing for this place, for example no flood zone at the point. No data is an answer, not a failure. |
| Record bundle | The full response for one address: place, every source result, findings, quiet rooms, letter facts and messages. |
| Finding | A record that becomes a ghost in spec 02. The finding kinds are: service line, hazard, flood zone, disaster history and radon. |
| Quiet room | A record that was checked and did not make a finding. It is shown so the visitor sees what was checked. |
| Letter facts | Records that spec 03 uses in the letter or the water system request, and that do not make a ghost: the likely water system and the NFIP claims. |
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
| Budget | The time allowed: 5 seconds for the geocoder, 5 seconds for each record source, 9 seconds for the whole address, and 10 seconds for the NFIP claims (source 8). |
| Cache entry | A stored source response, keyed by a SHA-256 hash, kept for at most 24 hours. |

Criterion ids are `01:<req>.<n>`. Correctness property ids are `P01.<n>`. Honesty rule ids H1 to H8 refer to .kiro/steering/honesty.md.

## Requirements

### Requirement 1. Address in

User story: as a visitor, I want to type one US address in one field, so that I get its records without an account.

1. WHEN the records service receives a request with an address, THE records service SHALL trim it, collapse runs of white space to one space, and remove control characters before using it.
2. IF the address is empty after step 1, or longer than 200 characters, THEN THE records service SHALL return the message "Please type a US street address, for example 1300 Perdido St, New Orleans, LA 70112." and call no source.
3. IF the request is not a JSON object with one string field `address`, or its body is larger than 2 KB, THEN THE records service SHALL reject it with HTTP status 400 and call no source.
4. THE records service SHALL need no account, key, cookie or login from the visitor.
5. THE records service SHALL make every call to a source from the server. The browser SHALL call only the records service.

### Requirement 2. Place from the Census geocoder

User story: as a visitor, I want the app to find my address and its census tract and county, so that the right records are read.

1. WHEN an address passes requirement 1, THE records service SHALL call the Census geocoder with the parameters in data.md, source 1.
2. WHEN the geocoder returns at least one match, THE records service SHALL take, from the first match, the matched address, the point, the tract, `STATE`, `COUNTY` and `TRACT`, and SHALL derive the house part, ZIP5 and county FIPS.
3. WHEN the geocoder returns a match, THE record bundle SHALL include the matched address, so the visitor can see which address was read.
4. IF the geocoder returns no match, THEN THE records service SHALL return the message for "geocoder, no match" in requirement 13 and call no record source.
5. IF the geocoder times out or fails, THEN THE records service SHALL return the matching geocoder message in requirement 13 and call no record source.
6. IF the matched address has no ZIP5, THEN THE records service SHALL mark the New York inventory and the NFIP claims as skipped, with the reason "no ZIP code in the matched address", and still call the other record sources.
7. THE records service SHALL NOT guess a place. It SHALL NOT use a partial match, a ZIP centroid or a city centroid in place of a geocoder match.

### Requirement 3. Flood zone at the point (source 2)

User story: as a visitor, I want to know whether this point is in a special flood hazard area, so that I know whether flood insurance is required for a federally backed mortgage.

1. WHEN the place is known, THE records service SHALL query NFHL layer 28 at the point with the parameters in data.md, source 2.
2. THE records service SHALL request only `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF` and `DFIRM_ID`. It SHALL NOT request or show an effective date from this layer.
3. IF the response body holds an `error` object, THEN THE records service SHALL treat the source as failed with kind "error", even when the HTTP status is 200.
4. WHEN at least one feature has `SFHA_TF` "T", THE records service SHALL make one flood zone finding and set the flag `floodInsuranceStatement` to true (H7).
5. WHEN features are returned and none has `SFHA_TF` "T", THE records service SHALL make a flood zone quiet room showing `FLD_ZONE` and `ZONE_SUBTY` as recorded, and SHALL set `floodInsuranceStatement` to false (H7).
6. WHEN no feature is returned, THE records service SHALL make a flood zone quiet room with the "no data" line from requirement 13 and set `floodInsuranceStatement` to false.
7. WHEN more than one feature is returned, THE records service SHALL keep every distinct `FLD_ZONE` and `ZONE_SUBTY` pair in the record.
8. THE flood zone template line MAY say "this address" or "this point", because the zone is read at the point (H1).

### Requirement 4. Hazard ratings for the tract (source 3)

User story: as a visitor, I want to see which natural hazards are rated high for this tract, and which were checked and are not, so that I know what was looked at.

1. WHEN the place is known, THE records service SHALL query the National Risk Index tract layer for the tract with the fields in data.md, source 3.
2. WHEN the tract feature is returned, THE records service SHALL read `NRI_VER`, `RISK_RATNG` and all 18 `_RISKR` fields.
3. WHEN a hazard's rating is "Very High" or "Relatively High", THE records service SHALL make one hazard finding for it.
4. WHEN a hazard's rating is any other value, including "Not Applicable", "No Rating", "Insufficient Data", blank or a value not seen before, THE records service SHALL make a hazard quiet room that shows the rating as recorded.
5. THE records service SHALL account for each of the 18 hazards exactly once, as a finding or a quiet room.
6. THE hazard template lines SHALL say "this tract" or "this census tract", and SHALL NOT contain the banned building phrases in H1.
7. IF no feature is returned for the tract, THEN THE records service SHALL return the "no data" message for the risk index and make no hazard finding.
8. IF the response body holds an `error` object, THEN THE records service SHALL treat the source as failed with kind "error".

### Requirement 5. Disaster history for the county (source 4)

User story: as a visitor, I want to know how many federal disasters were declared for this county and of what kinds, so that I can ask the seller about them.

1. WHEN the place is known, THE records service SHALL query OpenFEMA Disaster Declarations Summaries for the county with the parameters in data.md, source 4, and page with `$skip` until every row in `metadata.count` is read or the budget ends.
2. THE records service SHALL count distinct `disasterNumber` values, not rows.
3. WHEN at least one declaration is found, THE records service SHALL make one disaster history finding with: the distinct count, the count by `incidentType`, the most recent `declarationDate`, and the full list of distinct disasters with their number, type, title and declaration date.
4. WHEN no declaration is found, THE records service SHALL make a disaster history quiet room with the "no data" line from requirement 13.
5. IF the budget ends before every row is read, THEN THE records service SHALL mark the finding as partial and SHALL word the count as "at least <n>".
6. THE disaster history template line SHALL say "this county", or "this parish" or "this borough" when the county name ends with that word (H1).

### Requirement 6. New York lead service line inventory (source 5)

User story: as a New York visitor, I want to know what the water system recorded for the service line at this address, so that I know whether to ask for a replacement and a water test.

1. WHEN the geocoder's `STATE` is "36" and ZIP5 is known, THE records service SHALL query the New York inventory for rows in ZIP5 that can be an address-level or a street-level match.
2. WHEN the geocoder's `STATE` is not "36", THE records service SHALL mark the inventory as skipped, with the message for "inventory, outside New York" in requirement 13.
3. THE records service SHALL put every value taken from the address into a SoQL query only as a single-quoted string literal, with each single quote doubled.
4. THE records service SHALL keep only rows that are an address-level or a street-level match, and SHALL drop every other row before caching or returning the result.
5. WHEN at least one address-level match exists, THE records service SHALL use only the address-level matches and SHALL ignore street-level matches.
6. WHEN no address-level match exists and at least one street-level match exists, THE records service SHALL use the street-level matches and mark the result "street-level" (H3).
7. WHEN more than one row is used, THE records service SHALL report the most serious normalized category, in the order lead, galvanized requiring replacement, unknown, non-lead, no service, and SHALL report how many rows were used.
8. WHEN the reported category is lead, galvanized requiring replacement or unknown, THE records service SHALL make one service line finding.
9. WHEN the reported category is non-lead or no service, THE records service SHALL make a service line quiet room showing the category as normalized and the `sl_category` as recorded.
10. WHEN no row matches, THE records service SHALL make a service line quiet room with the "no data" line for the inventory.
11. THE records service SHALL keep, for each row used: `locality`, `street_address` as recorded, `zip_code`, `current_public_side_sl`, `customer_sl_material`, `public_sl_installation_or`, `customer_sl_installation`, `sl_category` as recorded, the normalized category, `building_type` and `note`.
12. WHEN an installation date is "0", blank or not a valid date, THE records service SHALL record it as "no date recorded" and SHALL NOT show "0" or treat it as a year.
13. WHEN the reported category is unknown, THE template line SHALL say the water system "has not yet identified" the line's material, and SHALL NOT call the line lead, non-lead, lead-free or safe (H2).
14. WHEN the result is street-level, THE template line SHALL say the record is for "this street", SHALL say it may not be the line for this address, and SHALL NOT contain "your" or the visitor's house number (H3).
15. THE source panel record for the inventory SHALL include the dataset's last update date, Oct 6, 2026 at the time of writing, read from the dataset's metadata or from configuration.

### Requirement 7. Service line category normalizer

User story: as the builder, I want every `sl_category` spelling mapped to one of five categories, conservatively, so that a messy row is never shown as non-lead.

1. THE normalizer SHALL map every input, including a missing value, to exactly one normalized category.
2. THE normalizer SHALL compare letter-folded values.
3. THE normalizer SHALL map these letter-folded values as follows, and nothing else:

   | Letter-folded value | Normalized category | Observed spellings (docs/sources/verified.md) |
   |---|---|---|
   | lead, leads | lead | "Lead", "lead", "leads" |
   | gslrr, grr, galvanizedrequiringreplacement | galvanized requiring replacement | "GSLRR" |
   | unknown, unknownsl, unknownleadstatusunknown | unknown | "Unknown", "unknown", "UNKNOWN-SL", "unknown SL", "Unknown - Lead Status Unknown", "un?known" |
   | nonlead | non-lead | "Non-Lead", "non lead", "Non-lead", "non-Lead", "Non lead", "non-lead", "Non -Lead" |
   | copper, plastic | non-lead | "copper", "Copper", "plastic" (see open question 2) |
   | noservice, noserv, ns | no service | "no service", "no serv.", "no.serv.", "n.s." |

4. THE normalizer SHALL map a missing value, a blank value, a spreadsheet error such as "Err:508" or "#REF!", and every value not in the table to unknown.
5. THE normalizer SHALL map all 27 values observed on Nov 18, 2026 as the table says. The test SHALL list each observed spelling verbatim.
6. THE record SHALL keep `sl_category` exactly as recorded beside the normalized category.

### Requirement 8. Water system that likely serves the address (source 6)

User story: as a visitor with a lead or unknown service line, I want the name of the water system to write to, so that I can ask it for the verified material, the replacement schedule and a water test.

1. WHEN the place is known, THE records service SHALL query the EPA community water system boundary layer at the point with the parameters in data.md, source 6.
2. WHEN one feature is returned, THE records service SHALL make a likely water system letter fact with `PWSID`, `PWS_Name`, `Symbology_Field`, `Data_Provider_Type`, `Population_Served_Count` and `Detailed_Facility_Report`.
3. WHEN more than one feature is returned, THE records service SHALL list every system and SHALL NOT pick one.
4. WHEN no feature is returned, THE records service SHALL record "no water system found" with the "no data" line from requirement 13.
5. EVERY template line about the water system SHALL say "the water system that likely serves this address", or "the water systems that likely serve this address" when there is more than one, and SHALL NOT say a system does serve it.
6. WHEN `Symbology_Field` is "Modeled", THE record SHALL say the boundary was modeled by EPA.
7. IF no likely water system is known, because none was found or the source failed, and a service line finding exists, THEN THE letter facts SHALL give the inventory row's `locality` and the line "The inventory does not name the water system."

### Requirement 9. Radon zone for the county (source 7)

User story: as a visitor, I want to know the county's EPA radon zone, so that I know whether to ask for a radon test.

1. WHEN the place is known, THE records service SHALL query the EPA radon zone layer by county FIPS with the parameters in data.md, source 7.
2. WHEN `RadonZone` is 1, THE records service SHALL make one radon finding.
3. WHEN `RadonZone` is 2 or 3, THE records service SHALL make a radon quiet room that shows the zone.
4. IF no feature is returned, or `RadonZone` is not 1, 2 or 3, THEN THE records service SHALL make a radon quiet room with the "no data" line for the radon map.
5. THE radon template line SHALL say "this county" (or "this parish" or "this borough", as in 01:5.6), SHALL say the zone is EPA's prediction for the county, and SHALL say EPA advises testing every home for radon (H1).

### Requirement 10. NFIP flood insurance claims by ZIP code (source 8)

User story: as a visitor, I want to know how many flood insurance claims were paid or filed in this ZIP code and in which years, so that the letter can ask the seller about flood history.

1. WHEN ZIP5 is known, THE records service SHALL query OpenFEMA NFIP Redacted Claims v3 with the parameters in data.md, source 8, paging with `$skip` until a page holds fewer than 1000 rows or the source's budget ends.
2. THE records service SHALL take only `metadata.count` and `yearOfLoss`. It SHALL NOT request, keep or return any other claim field.
3. WHEN every row is read, THE letter facts SHALL hold the count, the sorted list of distinct years of loss, and the number of claims in each year.
4. IF the budget ends before every row is read, THEN THE letter facts SHALL hold the count from `metadata.count`, mark the years as incomplete, and SHALL NOT give a year list or a year range.
5. WHEN the count is 0, THE letter facts SHALL hold the "no data" line for NFIP claims.
6. THE NFIP template line SHALL say "in this ZIP code" and SHALL NOT refer to any one building (H1).
7. THE NFIP claims SHALL make no finding and no quiet room. They are letter facts only.

### Requirement 11. Order, timeouts and retries

User story: as the judge, I want an answer in under ten seconds, so that the first visit works.

1. THE records service SHALL call the geocoder first, and SHALL call record sources 2 to 8 in parallel once the place is known.
2. THE records service SHALL stop waiting for the geocoder after 5 seconds.
3. THE records service SHALL stop waiting for each of sources 2 to 7 after 5 seconds, or when 9 seconds have passed since the request arrived, whichever comes first.
4. THE records service SHALL stop waiting for source 8 after 10 seconds from the request's arrival.
5. WHEN source 8 has not finished but sources 2 to 7 have, THE records service SHALL return the record bundle without waiting for source 8, and SHALL deliver the NFIP letter facts separately once source 8 finishes or times out. (How the second part is delivered is a design decision.)
6. WHEN a source call fails with a network error or HTTP status 5xx, and at least 1.5 seconds remain in that source's budget, THE records service SHALL retry it once. It SHALL NOT retry any call more than once.
7. THE records service SHALL send a descriptive `User-Agent` header with the app name on every call.
8. WHEN one record source fails, THE records service SHALL still return every other source result.
9. THE record bundle SHALL hold exactly one source result for each of sources 2 to 8.

### Requirement 12. 24-hour cache

User story: as the builder, I want repeat lookups to be fast and light on the public APIs, without keeping any address longer than a day.

1. THE records service SHALL cache each answered source response for at most 24 hours from the time it was fetched.
2. THE records service SHALL key each cache entry by a SHA-256 hash of the source name and the value the call depends on: the normalized address for the geocoder; the point for sources 2 and 6; the tract for source 3; the county FIPS for sources 4 and 7; the house part and ZIP5 for source 5; and ZIP5 for source 8.
3. THE records service SHALL NOT store an address, a house part, a matched address or a point in plain text in any cache key or file name.
4. THE records service SHALL NOT cache a failed source result.
5. WHEN a cache entry is 24 hours old or older, THE records service SHALL NOT serve it, and SHALL delete it no later than the next cache access.
6. THE record bundle SHALL show, for each source result, the time the record was fetched from the source.
7. THE records service SHALL keep the cache in server memory and SHALL NOT write it to disk.

### Requirement 13. A plain message for each failure

User story: as a visitor, I want to know which source did not answer and what still worked, so that I trust what is shown.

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

2. THE skipped message for the inventory outside New York SHALL be "This app reads a lead service line inventory only for New York State addresses."
3. THE skipped message for a missing ZIP5 SHALL be "The matched address has no ZIP code, so this record was not read."
4. WHEN a record source fails and at least one other record source answered, THE records service SHALL add "The other records are below." after the failure message.
5. WHEN the county name ends with "Parish" or "Borough", THE messages that say "this county" SHALL say "this parish" or "this borough" instead.
6. EVERY message SHALL follow copy.md: no emoji, no em or en dash, no exclamation mark, and none of the words banned in H4.
7. THE records service SHALL NOT show a stack trace, an HTTP body or a source's own error text to the visitor.

### Requirement 14. Source links and versions (H6)

User story: as a visitor, I want every record to link to its source, so that I can check it myself.

1. EVERY finding, quiet room and letter fact SHALL carry a non-empty https source link.
2. THE source link SHALL point to the record itself where the source allows it (for ArcGIS and Socrata sources, the exact query URL with `f=json` or the `.json` resource), and otherwise to the dataset's public page.
3. EVERY finding, quiet room and letter fact SHALL carry the dataset version or update date where the source gives one: `NRI_VER` for the risk index, the inventory's update date for source 5, and the ECHO `Detailed_Facility_Report` link for source 6.
4. THE record bundle SHALL include a list of every source checked, with its result: answered, no data, failed or skipped (H4).

### Requirement 15. Template lines and honesty

User story: as a visitor, I want every line to say only what the record says, at the right scope, so that I am not misled.

1. THE records service SHALL build one template line for each finding, quiet room and letter fact, without the model.
2. EVERY number and every date in a template line SHALL appear in the record it was built from, after the normalization in H5 (thousands separators removed, dates reduced to ISO form).
3. NO template line or message SHALL contain "safe", "safely", "safety", "risk-free" or "no risk", in any letter case (H4).
4. NO template line built from the risk index, disasters, radon or NFIP claims SHALL contain "your house", "your home", "your building", "this house", "this home" or "this building", in any letter case (H1).
5. WHEN the record bundle has no finding, THE record bundle SHALL hold the line "No high ratings on these records." followed by the list in 01:14.4 (H4).
6. THE record bundle SHALL keep every raw value it shows, so that spec 03 can check model text against the records (H5).
7. THE record bundle SHALL hold the flag `floodInsuranceStatement`, true if and only if the point is in an SFHA (H7).

### Requirement 16. Privacy and logs (H8)

User story: as a visitor, I want my address not to be kept, so that looking up a home leaves no trail.

1. THE records service SHALL NOT write the address, the house part, the matched address, the point or a ZIP+4 to any log, metric, error report, the evidence log or any storage other than the cache.
2. THE records service MAY log, for each call: the source name, the result kind, the HTTP status, the duration, the tract, the county FIPS and ZIP5.
3. WHEN a source call fails, THE log line SHALL NOT include the request URL, because it holds the point or the address.
4. THE records service SHALL need no account and SHALL set no cookie.
5. THE recorded fixtures SHALL hold no street address other than 1300 Perdido St and the placeholder street EXAMPLE, and New York rows SHALL use 16 EXAMPLE AVE in place of the real house number and street, with the row's coordinates replaced.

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
| P01.8 | For any installation date value, "0", blank and non-dates give "no date recorded", and a valid ISO date is kept as it was written. | 01:6.12 |
| P01.9 | For any address text, every SoQL query built from it holds that text only inside quoted literals, and parsing the literal back gives the original text. | 01:6.3 |
| P01.10 | For any assignment of ratings to the 18 hazards, each hazard appears exactly once, and it is a finding if and only if its rating is "Very High" or "Relatively High". | 01:4.3, 01:4.4, 01:4.5 |
| P01.11 | For any list of declaration rows, with duplicates and in any order, the distinct count equals the number of distinct `disasterNumber` values, and the counts by type sum to it. | 01:5.2, 01:5.3 |
| P01.12 | For any set of flood zone features, `floodInsuranceStatement` is true if and only if some feature has `SFHA_TF` "T", and a flood zone finding exists if and only if it is true. | 01:3.4, 01:3.5, 01:3.6, H7 |
| P01.13 | For any `RadonZone` value, 1 makes a finding, 2 and 3 make a quiet room showing the zone, and anything else makes the "no data" quiet room. | 01:9.2, 01:9.3, 01:9.4 |
| P01.14 | For any list of `yearOfLoss` values read in full, the year list is sorted and distinct, and the counts by year sum to the number of rows read. When fewer rows were read than `metadata.count`, no year list is given. | 01:10.3, 01:10.4 |
| P01.15 | For any number of water system features (0, 1 or more), the letter fact lists every system and never picks one, and every template line about it contains "likely". | 01:8.2, 01:8.3, 01:8.4, 01:8.5 |
| P01.16 | For any latency and outcome for each source, on a fake clock, the bundle holds exactly one source result per record source; no source of 2 to 7 is waited on past its 5 second limit or the 9 second total; source 8 is not waited on past 10 seconds; and no call is made more than twice. | 01:11.2 to 01:11.6, 01:11.9 |
| P01.17 | For any sequence of requests and times on a fake clock, a cache entry is served if and only if it is younger than 24 hours, a failed result is never cached, and no cache key contains the address, the house part or the point as text. | 01:12.1 to 01:12.5 |
| P01.18 | For any record bundle built from any combination of source results, every template line and message is free of the H4 banned words, of emoji and of em and en dashes. Lines built from the risk index, disasters, radon and NFIP claims are also free of the H1 building phrases. | 01:13.6, 01:15.3, 01:15.4, H1, H4 |
| P01.19 | For any service line result, an unknown category gives a line containing "has not yet identified" and none of "safe", "lead-free" or "non-lead", and a street-level result gives a line containing "this street" and neither "your" nor the house number. | 01:6.13, 01:6.14, H2, H3 |
| P01.20 | For any records, every number and every date in every template line appears in the record that line was built from, after H5 normalization. | 01:15.2, H5 |
| P01.21 | For any record bundle, every finding, quiet room and letter fact has a non-empty https source link, and the checked list names every record source exactly once. | 01:14.1, 01:14.4, H6 |
| P01.22 | For any address and any combination of source outcomes, the captured log output contains no part of the address, the house part, the matched address or the point, beyond ZIP5, the tract and the county FIPS. | 01:16.1 to 01:16.3, H8 |
| P01.23 | For any record bundle with no finding, the bundle holds "No high ratings on these records." followed by the checked list. | 01:15.5, H4 |

Example tests, named `01:<req>.<n> ...`, cover the rest. The ones that must exist:

- 01:7.5, the 27 observed spellings, verbatim;
- 01:4.2 and 01:4.3, the Perdido St tract fixture: hurricane Very High; inland flooding, hail, lightning and cold wave Relatively High; the other 13 hazards quiet;
- 01:3.5, the Perdido St flood fixture: zone X, "AREA WITH REDUCED FLOOD RISK DUE TO LEVEE", no finding, `floodInsuranceStatement` false;
- 01:6.8 and 01:6.12, a 16 EXAMPLE AVE lead row with `customer_sl_installation` "0";
- 01:6.6 and 01:6.14, an EXAMPLE AVE street-level row;
- 01:13.1, each message in the table;
- 01:3.3, an ArcGIS HTTP 200 response with an `error` body.

## Open questions

1. NFIP claims timing. One page took 0.1 to 2.9 seconds, and two pages once took 11.8 seconds. 01:11.5 returns the house first and sends the claims later. Is a second delivery acceptable, or should the letter wait for the claims, up to 10 seconds?
2. "copper" (78 rows) and "plastic" (47 rows) in `sl_category`. These are materials, not categories. The draft maps them to non-lead, as EPA's non-lead category covers such materials. The other choice is unknown, which would show a ghost that says the system "has not yet identified" a material it did name. Which do you want?
3. Radon threshold. The draft makes a ghost for zone 1 only and shows zones 2 and 3 as quiet rooms. Should zone 2 also make a ghost?
4. Disaster history ghost. The draft makes it whenever the county has at least one declaration. Almost every US county has one, so the ghost will nearly always appear. Should it need a threshold, for example a declaration in the last 10 years?
5. Large ZIP codes. Some ZIP codes have tens of thousands of claims, and paging them takes more than 10 seconds. The draft then gives the count without years (01:10.4). Is that enough, or should years come from a precomputed table (more work, in spec 04)?
6. Cache store. The draft keeps the cache in server memory (01:12.7). On Amplify, each server instance has its own cache, and a cold start empties it. Is that acceptable, or do you want a shared store (for example DynamoDB with a TTL), which means a cloud resource holding hashed keys and records for 24 hours?
7. Rate limiting. The records service makes up to about ten public API calls per address. Should spec 01 add a per-client rate limit on the route, so it cannot be used to flood the federal APIs?
8. Water system wording as an honesty rule. "The water system that likely serves this address" is in data.md, honesty.md H1 and 01:8.5. Should it become its own rule, H9?
9. The git history of commit 5d68450 still holds the Buffalo address's coordinates in docs/sources/verified.md. I removed them from the working copy. Removing them from history needs a history rewrite, which I have not done.
