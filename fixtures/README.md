# Fixtures

Responses recorded once from the real public sources on Nov 20, 2026, by `scripts/record-fixtures.ts` (spec 01, task 2.3). Tests read them and never call the network.

The only address in these files is the brief's test address, 1300 Perdido St, New Orleans, LA 70112, and the placeholder street EXAMPLE. Every New York inventory row and the New York geocoder response were edited in memory before they were written: the house part is 16 EXAMPLE AVE (EXAMPLE AVE for a street-level row), and the coordinates are the Delaware Park point.

Each edited inventory row also holds only the fields data.md lists for the inventory, plus `state` and `location`. Its ZIP is 14202, every recorded installation date is 1950-01-01 ("0" and blank are kept), and a non-blank `note` is "Locid: 00000". Any column of the inventory can be searched, so a real ZIP, date or note could lead back to one home.

The New York geocoder fixture was recorded for Buffalo City Hall, a public building. Its ZIP (14202) and its census tract are Buffalo City Hall's.

Files whose JSON holds a `_fixture` key are synthetic: `disasters/synthetic-empty.json` (the recorded Orleans Parish metadata with `count` 0 and no rows) and `water/synthetic-overlap.json` (two recorded features joined into one response).

## Made-up points

Each point is open water or public land, never a building. Coordinates are longitude, latitude.

- -90.0, 25.0: open water in the Gulf of Mexico, far offshore. Chosen so the flood map and the water system boundaries return no feature. Used by `nfhl/empty-open-water-gulf-of-mexico.json` and `water/none-open-water-gulf-of-mexico.json`.
- -90.125, 29.775: public land, swamp in the Barataria Preserve of Jean Lafitte National Historical Park, Jefferson Parish, Louisiana, away from the visitor center and trails. Chosen to be inside a special flood hazard area; it gave zone AE and `SFHA_TF` "T". Used by `nfhl/sfha-public-land-barataria-preserve.json`.
- -78.858, 42.936: public land inside Delaware Park, Buffalo, NY, on the Meadow golf course, with no building within 100 m, in Erie County. Chosen as the one point every New York fixture uses in place of real coordinates, and to read EPA radon zone 1 for Erie County. Used by `radon/zone-1-public-land-delaware-park-buffalo.json`, `geocoder/edited-16-example-ave-ny-delaware-park-point.json` and the edited `nylsl/` rows.
- -72.6808, 41.7652: public land, lawn in Bushnell Park, Hartford, CT. Chosen to read the radon layer's Connecticut county code without a leading zero (`CountyFIPS` "9003", zone 3), and to supply the second recorded feature (CT0640011) in `water/synthetic-overlap.json`. Used by `radon/leading-zero-public-land-bushnell-park-hartford.json`.

Two points were tried for the flood hazard case and not kept, because neither gave `SFHA_TF` "T": -90.435, 30.03 in the Bonnet Carre Spillway, Louisiana (no feature), and -90.08, 30.045 in open water on Lake Pontchartrain (`SFHA_TF` "F"). No recorded fixture uses them.

## Added on Dec 3, 2026

Recorded for the built-in New York sample on the page (spec 02, task 2.1), at the Delaware Park point above or for the public places the edited geocoder fixture already names. No address, ZIP code or coordinate is in these files.

- `nfhl/delaware-park-buffalo.json`: the flood zone at the Delaware Park point (zone X, `SFHA_TF` "F").
- `water/delaware-park-buffalo.json`: the water system boundary at the Delaware Park point (NY1400422).
- `nri/buffalo-city-hall-tract.json`: the National Risk Index for the census tract of Buffalo City Hall, a public building, as in the edited geocoder fixture.
- `disasters/erie-page-1.json`: the disaster declarations for Erie County, NY (27 rows).
- `nylsl/grouped-categories.json`: the inventory's row count per `sl_category` (27 groups), from `scripts/headline.ts`. Counts only.

No NFIP claims recording was made for the New York sample, because a ZIP code with years of loss is not committed for a New York place. The sample says so.

## Added on Dec 3, 2026 for spec 06

`lsl-nearby/` holds statistics replies from seven water systems' service line layers (source 9, docs/sources/verified.md Part 7): the class and its count, with the reply's `fields` list, and nothing else. No row, address, ZIP code, coordinate or geometry is in them. Each was a count-only query with a 250 meter distance at a point kept in memory and never written: a city hall point for `philadelphia-slclass.json`, `san-antonio-sys-mat.json`, `san-antonio-cus-mat.json`, `pittsburgh-public.json` and `pittsburgh-private.json`, and a point on the Washington Monument grounds, public land, for `dc-few.json` (total 1). `error-body.json` is the ArcGIS error body for a group field the layer does not have.
