---
inclusion: always
---

# Data sources

Five public sources. None needs a key, a token or a login. Every one was re-checked without a key on Nov 18, 2026 with 1300 Perdido St, New Orleans, LA 70112 and a Buffalo, NY address marked Lead in the inventory (kept out of the repository, because it is one household's record). The calls and results are in docs/sources/verified.md.

Never add a source that needs a key or a login. Never invent an endpoint or a field. A new source goes into docs/sources/verified.md, with the call and the result, before any code uses it.

## 1. Census geocoder

- Endpoint: `https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress`
- Parameters: `address`, `benchmark=Public_AR_Current`, `vintage=Current_Current`, `layers=Census Tracts`, `format=json`.
- What we take, from `result.addressMatches[0]`:
  - `matchedAddress`;
  - `coordinates.x`, the longitude, and `coordinates.y`, the latitude;
  - from `geographies["Census Tracts"][0]`: `GEOID` (11 digits), `STATE`, `COUNTY` and `TRACT`.
- No match means no records. Say so plainly and do not guess a place.

## 2. FEMA National Flood Hazard Layer, Flood Hazard Zones (layer 28)

- Endpoint: `https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query`
- Parameters: `geometry=<x>,<y>`, `geometryType=esriGeometryPoint`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, `outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID`, `returnGeometry=false`, `f=json`.
- What we take: `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF` ("T" means a special flood hazard area) and `DFIRM_ID`.
- Layer 28 has no effective-date field. Asking for one in `outFields` returns HTTP 200 with an error body (code 400).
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

## 5. New York State Lead Service Line Inventory (Socrata j63k-4n92)

- Endpoint: `https://health.data.ny.gov/resource/j63k-4n92.json`
- Use it only when the geocoder's state is "36".
- Query: `$where=upper(street_address)='<NUMBER STREET>' AND zip_code='<ZIP>'`, with the address built from the geocoder's matched address. Then try a street-level match, which honesty rule H3 governs.
- What we take: `locality`, `street_address`, `zip_code`, `current_public_side_sl`, `customer_sl_material`, `public_sl_installation_or`, `customer_sl_installation`, `sl_category`, `building_type` and `note`.
- `sl_category` needs the normalizer in spec 01. A blank category, a spreadsheet error such as `Err:508` or `#REF!`, or any unrecognized spelling normalizes to unknown, never to non-lead.
- Installation dates of "0" or blank mean no date was recorded. Show "no date recorded". Never show "0".
- The dataset has no water system name or PWSID column. See the open question in docs/sources/verified.md before building the water system request.
- Rows were last updated Oct 6, 2026, per the dataset's `rowsUpdatedAt`. Show that date on the source panel.

## Calls

- Server route handlers make every call. The browser calls only our own routes.
- Timeouts:
  - geocoder: 5 seconds;
  - each record source: 5 seconds;
  - the record sources run in parallel after the geocoder;
  - total budget for one address: 9 seconds.
- A source that times out or errors becomes a named, plain message for that source, for example "The flood map did not answer in time." The other sources still show.
- Send a descriptive `User-Agent`. Do not retry more than once.

## Cache

- Cache each source's response for 24 hours, keyed by a SHA-256 hash of the normalized address or of the tract or county id.
- The address itself is never a key in plain text, and never sits in a file name.
- Nothing about an address outlives the 24-hour cache entry.

## Privacy

- No address, coordinates, matched address or full ZIP+4 goes into logs, analytics, error reports, the evidence log or any storage other than the cache.
- Logs may hold the source name, the status, the duration and the tract or county FIPS code.
- Recorded fixtures may hold only the test address, 1300 Perdido St, New Orleans, LA 70112. The fixture-check hook and `npm run check:fixtures` enforce this.
