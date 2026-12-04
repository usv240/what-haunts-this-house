# Field study: the records service on public buildings

Run date: 2026-12-04 (local date of the machine that ran it). The run took 11 min 34 s. It looked up 50 public buildings. This file holds counts, rates, durations, source names and area names only. It names no building, address, coordinates or page.

## Method

- Sample source: the OpenStreetMap Overpass API, keyless, instance used: https://overpass-api.de/api/interpreter. One query per area for `amenity=townhall`, `amenity=courthouse` and `amenity=library` with `addr:housenumber` and `addr:street`. A candidate also needs `addr:city` or `addr:postcode`, and is dropped if its `building` tag is house, residential or apartments.
- Areas: New York State (15 buildings) and the seven cities whose water systems publish nearby counts (5 each), 50 in all. Each area is the OSM administrative boundary with a fixed Wikidata id (for Washington, DC, the place boundary that carries the District's Wikidata id); the script checks the boundary name before use.
- Selection: candidates sorted by OSM element id, then evenly spaced, taking index floor(i times n divided by k). There is no random seed: the rule is deterministic, so a rerun on the same OSM data picks the same buildings.
- Lookup: one address line from the address tags, then the app's own `createRecordsService` from packages/records, one lookup at a time, with a fresh in-memory cache for each lookup, so no lookup reuses another's answer.
- HTTP: Node fetch with the User-Agent "what-haunts-this-house field study (Kiroween 2026; https://github.com/usv240/what-haunts-this-house)", behind a throttle of at most one request per second to any one host. The throttle counts against each source's 5 second timeout and the 9 second budget, so it can only make the app look slower.
- Time to the house: from the call to `lookup` until the bundle is returned, the moment the page can draw the house. The NFIP claims source has its own 10 second budget and does not hold back the house; the script waits for it afterwards to record its result.
- Rooms: the six rooms of the drawn house (roof, attic, walls, ground floor, basement, yard), from the page's own view model (`viewModel` in packages/web/src/view.ts). A room counts when it shows at least one ghost or quiet room, or, for the basement, an answered count of service lines within 250 meters.
- Source kinds come from the service's own log events and the bundle's checked list: answered, answered with no record, failed (an error or a body with an error), timed out, skipped (the source does not apply), and not asked.

## Sample by area

| Area | Target | Qualifying candidates | Sampled | Houses drawn |
|---|---|---|---|---|
| New York State | 15 | 2128 | 15 | 15 |
| Philadelphia | 5 | 70 | 5 | 5 |
| San Antonio | 5 | 30 | 5 | 5 |
| Dallas | 5 | 20 | 5 | 5 |
| Denver | 5 | 39 | 5 | 5 |
| Detroit | 5 | 21 | 5 | 4 |
| Washington, DC | 5 | 48 | 5 | 5 |
| Pittsburgh | 5 | 23 | 5 | 4 |
| All | 50 | 2379 | 50 | 48 |

## Results

"Cannot tell" counts the lookups where the measure cannot be decided: for the time and the rooms, a lookup that drew no house; for the geocoder, a lookup where the geocoder failed or timed out, so it is not known whether it would have matched.

| Measure | Value | Cannot tell |
|---|---|---|
| Houses drawn | 48 of 50 (96 percent) | 0 of 50 (0 percent) |
| Geocoder could not match the address | 2 of 50 (4 percent) | 0 of 50 (0 percent) |
| Geocoder failed or timed out | 0 of 50 (0 percent) | 0 of 50 (0 percent) |
| Median time to the house | 2.0 s | 2 of 50 (4 percent) |
| 90th percentile time to the house | 5.5 s | 2 of 50 (4 percent) |
| Rooms with at least one record | 288 of 288 (100 percent) | 2 of 50 (4 percent) |

Times use the nearest-rank method over the lookups that drew a house.

## Each record source

Counts are lookups. "Answered rate" is answered plus answered with no record, over all lookups. "Not asked" is a lookup the geocoder did not place, and it is the "cannot tell" share. Skipped means the source does not apply: the New York inventory outside New York State; the nearby counts when the likely water system is not one of the seven covered systems or the water system map did not answer; the NFIP claims when the matched address has no ZIP code.

| Source | Answered | Answered, no record | Failed | Timed out | Skipped | Not asked | Answered rate | Cannot tell |
|---|---|---|---|---|---|---|---|---|
| FEMA flood map | 39 | 3 | 0 | 6 | 0 | 2 | 42 of 50 (84 percent) | 2 of 50 (4 percent) |
| FEMA National Risk Index | 48 | 0 | 0 | 0 | 0 | 2 | 48 of 50 (96 percent) | 2 of 50 (4 percent) |
| FEMA disaster declarations | 48 | 0 | 0 | 0 | 0 | 2 | 48 of 50 (96 percent) | 2 of 50 (4 percent) |
| New York lead service line inventory | 8 | 7 | 0 | 0 | 33 | 2 | 15 of 50 (30 percent) | 2 of 50 (4 percent) |
| EPA community water system boundaries | 41 | 7 | 0 | 0 | 0 | 2 | 48 of 50 (96 percent) | 2 of 50 (4 percent) |
| Lead service line counts within 250 meters | 25 | 0 | 0 | 5 | 18 | 2 | 25 of 50 (50 percent) | 2 of 50 (4 percent) |
| EPA radon zone map | 48 | 0 | 0 | 0 | 0 | 2 | 48 of 50 (96 percent) | 2 of 50 (4 percent) |
| FEMA flood insurance claims (NFIP) | 41 | 7 | 0 | 0 | 0 | 2 | 48 of 50 (96 percent) | 2 of 50 (4 percent) |

## Usage policies

- Overpass API: the public instances list (https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances), read on the run date, gives each instance's policy. The script tries the main instance, retries it once after 30 s, then tries the other keyless instances the page lists as open to any project, in this order, and keeps the first that answers:
  - https://overpass-api.de/api/interpreter: the main instance, operated by FOSSGIS: one-off manual queries are allowed, and use by websites and apps that only read OSM data is discouraged.
  - https://overpass.private.coffee/api/interpreter: Private.coffee: free to use in any project, no rate limit, notice asked for large projects.
  - https://maps.vk.com/osm/tools/overpass/api/interpreter: VK Maps: free to use in any project, no request limits at present.
  - https://ovp.dresel.systems/api-na/interpreter: dresel.systems, North America extract: free, no key, at most 4 parallel queries per address, a User-Agent that names the app asked for.
  - This study is a one-off run of eight queries, one per area, at most one per second to a host, with a descriptive User-Agent.
- Census geocoder: the documentation (https://www.census.gov/programs-surveys/geography/technical-documentation/complete-technical-documentation/census-geocoder.html) describes single address lookups and batches of up to 10,000 addresses through its API. The Census Bureau API terms of service (https://www.census.gov/data/developers/about/terms-of-service.html) ask users not to use the data to identify any person, household, business or other entity, and reserve the right to limit calls. This study sends one address at a time, at most one request per second, and publishes no address or match.
- The other record sources are the public sources in .kiro/steering/data.md, called the same way the app calls them.

## Scope and what each measure teaches

- This is a held-out evaluation: the 50 buildings are picked by a fixed rule from OpenStreetMap, and none of them is in any test or fixture.
- The sample is public buildings tagged in OpenStreetMap (town halls, courthouses and libraries), chosen in place of homes. Their addresses, flood zones and tracts can differ from those of the homes a visitor types.
- The areas are the covered systems' cities and New York State. Next: a national sample.
- OSM address tags can be incomplete or written in a form the Census geocoder does not match. A no-match counts against the app here.
- The throttle slows calls to a host that two sources share, so times here can be longer than a visitor sees.
- This is one run, on one day. Source outages and slow answers on that day show in the counts.
- A city boundary differs from a water system's service area, so a building in a covered city can sit outside its covered system.

## Rerun

`node scripts/field-study.ts` (or `npm run field-study`). Add `--keep` to keep the raw Overpass replies in `.cache/field-study/`. Without it, the folder is deleted when the run ends.
