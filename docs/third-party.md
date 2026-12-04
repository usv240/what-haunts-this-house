# Third-party material and pre-existing work, in full

Moved from the README on Dec 4, 2026, unchanged.


Pre-existing work: docs/brief.md (Nov 14, 2026, written with Claude Code before Kiro work began). No code, data or users are shared with any other entry.

Direct dependencies:

| Package | Version | Licence | Use |
|---|---|---|---|
| next | 15.5.29 | MIT | the page and the server routes |
| react, react-dom | 19.1.10 | MIT | the page |
| @aws-sdk/client-bedrock-runtime | 3.1184.0 | Apache-2.0 | the model step on the server version |
| typescript | 7.0.2 (root), 5.9.3 (packages/web, for Next only) | Apache-2.0 | type checking |
| vitest | 5.1.1 | MIT | tests |
| fast-check | 4.10.3 | MIT | property tests |
| jsdom | 31.0.1 | MIT | page tests |
| axe-core | 4.14.1 | MPL-2.0 | accessibility tests |
| cross-env | 10.1.0 | MIT | build script |
| rolldown | 1.2.19 | MIT | bundles the Lambda function |
| @types/node, @types/react, @types/react-dom, @types/jsdom | 26.6.6, 19.3.3, 19.3.0, 30.0.0 | MIT | types |

Their own dependencies are listed with licences in `package-lock.json`. No image or icon is downloaded: the house, the ghosts and the info icon are drawn in SVG and CSS.

One font is bundled: Fraunces, weight 800, Latin subset, by the Fraunces Project Authors, under the SIL Open Font License 1.1 (packages/web/app/fraunces-OFL.txt). It sets only the title and the "4 million" number, and is served from this site, not from a font service. The rest of the page uses system fonts.

Model: Claude Haiku 5.5 by Anthropic, through Amazon Bedrock, called only by the server version, under the AWS Service Terms and Anthropic's terms for Bedrock.

Data sources, all public and keyless:

| Source | Publisher | Terms |
|---|---|---|
| Census Geocoder, https://geocoding.geo.census.gov | US Census Bureau | US federal government work, public domain |
| National Flood Hazard Layer, https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer | FEMA | US federal government work, public domain |
| National Risk Index, census tracts (December 2025), https://www.fema.gov/flood-maps/products-tools/national-risk-index | FEMA | US federal government work, public domain |
| OpenFEMA Disaster Declarations Summaries v2 and FIMA NFIP Redacted Claims v3, https://www.fema.gov/about/reports-and-data/openfema | FEMA | OpenFEMA terms and conditions: public data, no endorsement implied |
| Community Water System Service Area Boundaries, https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer | US EPA | US federal government work, public domain; boundaries are estimates |
| Map of Radon Zones (1993), https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer | US EPA | US federal government work, public domain |
| New York State Lead Service Line Inventory, https://health.data.ny.gov/d/j63k-4n92 | New York State Department of Health | Open NY terms of use |
| Service line inventory layers of seven water systems, read as counts only; each layer URL is in docs/sources/verified.md Part 7 | Philadelphia Water Department, San Antonio Water System, Dallas Water Utilities, Denver Water, Detroit Water and Sewerage Department, DC Water, Pittsburgh Water | Public ArcGIS layers published by each system |

The page makes no claim about a building beyond its flood zone and, where the New York inventory lists it, its service line. Ratings describe the census tract, the county or the ZIP code, and the page says which.
