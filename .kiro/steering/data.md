---
inclusion: always
---

# Data sources

Nine public sources: the brief's five, plus the EPA water system boundaries (6), the EPA radon zones (7), the NFIP claims (8) and the nearby lead service line counts (9, added in spec 06 on Dec 3, 2026). None needs a key, a token or a login. Every one was checked without a key on Nov 18, 2026 with 1300 Perdido St, New Orleans, LA 70112 and a Buffalo, NY address marked Lead in the inventory (kept out of the repository, because it is one household's record). The calls and results are in docs/sources/verified.md.

Superfund sites are out of scope.

Never add a source that needs a key or a login. Never invent an endpoint or a field. A new source goes into docs/sources/verified.md, with the call and the result, before any code uses it.

## 1. Census geocoder

- Endpoint: `https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress`
- Parameters: `address`, `benchmark=Public_AR_Current`, `vintage=Current_Current`, `layers=Census Tracts,Counties`, `format=json`.
- What we take, from `result.addressMatches[0]`:
  - `matchedAddress`;
  - `coordinates.x`, the longitude, and `coordinates.y`, the latitude;
  - from `geographies["Census Tracts"][0]`: `GEOID` (11 digits), `STATE`, `COUNTY` and `TRACT`;
  - from `geographies["Counties"][0]`: `NAME`, for example "Orleans Parish", which picks "this county", "this parish" or "this borough".
- No match means no records. Say so plainly and do not guess a place.

## 2. FEMA National Flood Hazard Layer, Flood Hazard Zones (layer 28)

- Endpoint: `https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query`
- Parameters: `geometry=<x>,<y>`, `geometryType=esriGeometryPoint`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, `outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID`, `returnGeometry=false`, `f=json`.
- What we take: `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF` ("T" means a special flood hazard area) and `DFIRM_ID`.
- Layer 28 has no effective-date field (no `EFF_DATE`). Never ask for one and never show a map date from this layer. Asking for it in `outFields` returns HTTP 200 with an error body (code 400, "Failed to execute query.").
- Check the body for `error` on every ArcGIS call.

## 3. FEMA National Risk Index, census tracts

- Endpoint: `https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query`
- Parameters: `where=TRACTFIPS='<GEOID>'`, `returnGeometry=false`, `f=json`, and `outFields` listing the fields below.
- What we take:
  - `NRI_VER`, which was "December 2025" on Nov 18, 2026;
  - `RISK_RATNG`;
  - the 18 hazard ratings: AVLN, CFLD, CWAV, DRGT, ERQK, HAIL, HWAV, HRCN, ISTM, LNDS, LTNG, IFLD, SWND, TRND, TSUN, VLCN, WFIR and WNTW, each with the suffix `_RISKR`.
- Ratings seen: "Very High", "Relatively High", "Relatively Moderate", "Relatively Low", "Very Low", "No Rating", "Not Applicable" and "Insufficient Data".
- Only "Very High" and "Relatively High" make a ghost. Every other rating is a quiet room.

## 4. OpenFEMA Disaster Declarations Summaries (v2)

- Endpoint: `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries`
- Parameters:
  - `$filter=fipsStateCode eq '<STATE>' and fipsCountyCode eq '<COUNTY>'`
  - `$select=disasterNumber,declarationType,incidentType,declarationTitle,declarationDate,incidentBeginDate`
  - `$orderby=declarationDate desc`
  - `$count=true`
  - `$top` up to 1000, and page with `$skip`.
- What we take: the fields in `$select` and `metadata.count`.
- One disaster can have several rows, one per designated area. Count distinct `disasterNumber` values.
- Connecticut (state "09"): OpenFEMA files declarations under the former counties, while the geocoder gives planning regions, so the query would wrongly find none. Skip this source for Connecticut with a plain message (verified.md Part 5).

## 5. New York State Lead Service Line Inventory (Socrata j63k-4n92)

- Endpoint: `https://health.data.ny.gov/resource/j63k-4n92.json`
- Use it only when the geocoder's state is "36".
- Query: `$where=upper(street_address)='<NUMBER STREET>' AND zip_code='<ZIP>'`, with the address built from the geocoder's matched address. Then try a street-level match, which honesty rule H3 governs.
- What we take: `locality`, `street_address`, `zip_code`, `current_public_side_sl`, `customer_sl_material`, `public_sl_installation_or`, `customer_sl_installation`, `sl_category`, `building_type` and `note`.
- `sl_category` needs the normalizer in spec 01. It has 27 distinct values, listed with counts in docs/sources/verified.md. A blank category, a spreadsheet error such as `Err:508` or `#REF!`, or any unrecognized spelling normalizes to unknown, never to non-lead.
- The inventory uses "0" for no installation date, in `public_sl_installation_or` and `customer_sl_installation`. "0" or blank means no date was recorded. Show "no date recorded". Never show "0", and never treat it as a year.
- The dataset has no water system name or PWSID column. Source 6 supplies the likely water system.
- Rows were last updated Oct 6, 2026, per the dataset's `rowsUpdatedAt`. Show that date on the source panel.

## 6. EPA community water system service area boundaries

- Endpoint: `https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query`
- Parameters: `geometry=<x>,<y>`, `geometryType=esriGeometryPoint`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, `outFields=PWSID,PWS_Name,Symbology_Field,Data_Provider_Type,Population_Served_Count,Detailed_Facility_Report`, `returnGeometry=false`, `f=json`.
- What we take: `PWSID`, `PWS_Name`, `Symbology_Field` ("Modeled" or "System Sourced"), `Data_Provider_Type`, `Population_Served_Count` and `Detailed_Facility_Report` (an ECHO link).
- The boundaries are estimates. Word it as honesty rule H9 says: "the water system that likely serves this address".
- No feature means no water system was found for the point. More than one feature means overlapping boundaries: list each, and do not pick one.

## 7. EPA radon zones by county

- Endpoint: `https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0/query`
- Parameters: `geometry=<x>,<y>`, `geometryType=esriGeometryPoint`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, `outFields=CountyFIPS,CountyName,StateName,RadonZone`, `returnGeometry=false`, `f=json`.
- Query by point, never by county FIPS: the layer stores codes without the leading zero ("9003", not "09003") and uses Connecticut's former counties (verified.md Part 5).
- What we take: `RadonZone`, which is 1, 2 or 3, and `CountyName`.
- The map dates from 1993 and describes the county. Word it with the scope word from the geocoder's county name ("this county", "this parish", "this borough", "this city" or "this area"). EPA says the map does not show whether a given home needs a test, and that every home should be tested.

## 8. OpenFEMA NFIP Redacted Claims (v3), by ZIP

- Endpoint: `https://www.fema.gov/api/open/v3/NfipClaims`
- Parameters: `$filter=reportedZipCode eq '<ZIP5>'`, `$select=yearOfLoss`, `$top=1000`, `$skip=<n>`, `$count=true`. Page until a page has fewer than 1000 rows.
- What we take: `metadata.count` and the `yearOfLoss` of each row. Nothing else. We group by year ourselves, because `$apply` is ignored.
- It is for the letter only, worded as "in this ZIP code". It says nothing about any one building.

## 9. Lead service line counts near the address (spec 06)

- Seven water systems publish a keyless ArcGIS layer of their service line inventory. The covered list, keyed by PWSID, is in packages/records/src/sources/lsl-nearby.ts. Layers, fields, calls and results: docs/sources/verified.md Part 7.
  - PA1510001 Philadelphia Water Department, SLClass.
  - TX0150018 San Antonio Water System, sys_mat (system side) and cus_mat (customer side).
  - TX0570004 Dallas Water Utilities, bothsidesstatus.
  - CO0116001 Denver Water, lsli_final_lead_cat.
  - MI0001800 Detroit Water and Sewerage Department, FEDERALCLASSIFICATION.
  - DC0000002 DC Water, Display_Category.
  - PA5020038 Pittsburgh Water, FinalReportedMaterialPublic (system side) and FinalReportedMaterialPrivate (customer side).
- Read it only when source 6 answers with a PWSID in the covered list. It runs after source 6, inside the 9 second total budget, with the 5 second source timeout.
- One GET per class field: <layer>/query?where=1=1&geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&distance=250&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outStatistics=[{"statisticType":"count","onStatisticField":"OBJECTID","outStatisticFieldName":"n"}]&groupByFieldsForStatistics=<field>&returnGeometry=false&f=json.
- Counts only. Never outFields, never a row, never geometry. Every layer also holds street addresses, and some hold account or parcel ids.
- What we take: each group value (the class, as the system names it) and its count `n`. A blank group shows as "no class recorded".
- Result kinds: answered, few (total under 10), not-covered, failed, timed-out. Check the body for error.
- Word it as honesty rule H10 says: "within 250 meters of this address". A nearby count is never a ghost and is never the address's own line.
- Show the link to the system's own service line lookup page, the layer link and its update date.
## Calls

- Server version (Amplify Hosting): server route handlers make every call. The browser calls only our own routes.
- Static version (GitHub Pages, approved by the user on Dec 3, 2026): the page calls each source directly, with no proxy. The geocoder is read with `format=jsonp`; every other source answers a browser (docs/sources/verified.md Part 6). The page says that each source sees the query and the visitor's network address. Spec 01 requirement 18 governs it.
- Timeouts:
  - geocoder: 5 seconds;
  - each record source: 5 seconds;
  - the record sources run in parallel after the geocoder;
  - total budget for one address: 9 seconds;
  - the NFIP claims source (8) has its own 10 second budget, starts with the others, and does not hold back the house. Its result is cached. While it is running, the bundle marks the NFIP letter facts "pending", and the App fetches them later from our own route, with ZIP5 in a POST body, never in a URL.
- A source that times out or errors becomes a named, plain message for that source, for example "The flood map did not answer in time." The other sources still show.
- Send a descriptive `User-Agent`. Do not retry more than once.

## Cache

- Cache each source's response for 24 hours, keyed by a SHA-256 hash of the normalized address or of the tract or county id.
- The address itself is never a key in plain text, and never sits in a file name.
- Nothing about an address outlives the 24-hour cache entry.
- The cache lives in server memory only, never on disk or in a shared cloud store. In the static version it lives in the page's memory only. It holds at most 500 entries. When it is full, the oldest entry goes first.

## Rate limits

- Named limits, kept in one module: `RECORDS_PER_CLIENT` 10, `CLAIMS_PER_CLIENT` 10, `RECORDS_PER_INSTANCE` 120, `WINDOW_SECONDS` 60. Spec 01 requirement 17 is the source of truth.
- Each window is fixed: it starts with the first request after the previous window ended and lasts 60 seconds. It does not slide.
- The client IP is the last `X-Forwarded-For` entry. CloudFront appends the viewer address there; Amplify Hosting does not document its own hop, so check it on the deployed app.
- The client key is a SHA-256 hash of the client IP with a random salt made at process start. It is held in memory only, kept only as long as its window lasts, and never logged.
- Over a limit, the route returns HTTP 429 and a plain message that says when to try again. The refused request still counts.

## Privacy

- No address, coordinates, matched address, ZIP code or client IP goes into logs, analytics, error reports, the evidence log or any storage other than the cache.
- Logs may hold only the source name, the result kind, the HTTP status, the duration, the tract and the county FIPS code.
- Recorded fixtures may hold only the test address, 1300 Perdido St, New Orleans, LA 70112, and the placeholder street EXAMPLE. New York inventory rows go into fixtures with the house number and street replaced by 16 EXAMPLE AVE, other fields kept. Coordinates from a real New York row are replaced too. The fixture-check hook and `npm run check:fixtures` enforce the address part.
- The Buffalo address used to check the sources stays out of the repository: no house number, street or coordinates.
