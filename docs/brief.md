# What Haunts This House (working name)

Brief written Nov 14, 2026 by Claude Code with the entrant, before any Kiro work on this repo. The write-up discloses it. Kiro turns it into steering, specs, code, tests and hooks.

## One line

Type any US address and meet what haunts it. The lead in the water pipe, the flood zone, the natural hazards and the past disasters on public record for that place appears as a ghost in a drawn house, each with its source. The app then writes the questions to put to the seller or landlord before you sign.

## Category

Costume Contest: a haunting interface where the spooky design serves the function. Here the ghosts are the data. Each one is a real federal record, and the house is empty when the records are quiet.

## Who it is for

Someone about to buy or rent a home. The judge is the first user: they type their own address and get an answer in under ten seconds.

## The loop

1. **Address in.** One text field. A US street address.
2. **Place.** The Census geocoder returns coordinates, state, county and census tract.
3. **Records.** Three federal sources are read for that place (table below).
4. **Ghosts.** The first and most serious ghost is the water service line: when the state inventory lists the address's line as lead, as galvanized needing replacement, or as unknown, a ghost appears under the sink with the material and the installation date the water system recorded. New York publishes this for the whole state; other places are added only when their inventory is public and queryable. Then one ghost per hazard rated "Relatively High" or "Very High" for the tract. One for the flood zone when the point is in a special flood hazard area. One for the county's disaster history. Each ghost has a name, one line written by the model from its record, the record itself, and a link to the source. Hazards rated low, or "Not Applicable", are shown as quiet rooms, so the visitor sees what was checked.
5. **The deed.** For a lead or unknown service line: the water system's name, and the request to send it, asking for the line's verified material, the replacement schedule and a water test. Then a letter to the seller or landlord, built from the ghosts that appeared: written questions about past flood damage, insurance claims and repairs, plus the documents to request. When the point is in a special flood hazard area, the page says plainly that a federally backed mortgage there requires flood insurance. The letter can be copied or printed.

## Data (each source answered without a key on Nov 14, 2026)

| Source | What we take | Endpoint |
|---|---|---|
| Census geocoder | Coordinates, state, county and tract for an address | https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress (with `layers=Census Tracts`) |
| FEMA National Flood Hazard Layer | Flood zone at the point (`FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF`) | https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query |
| FEMA National Risk Index, census tracts | Rating for 18 hazards (fields ending `_RISKR`), overall `RISK_RATNG`, version `NRI_VER` ("December 2025" on Nov 14) | https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query |
| OpenFEMA disaster declarations | Every federal disaster declared for the county, with type and date | https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries |
| New York State Lead Service Line Inventory | Per service line: locality, street address, ZIP, public-side and customer-side material, installation date, `sl_category`. 5,863,097 rows, updated Oct 6, 2026 | https://health.data.ny.gov/resource/j63k-4n92.json (Socrata, keyless) |

Test address used: 1300 Perdido St, New Orleans, LA 70112. It resolved to tract 22071013400, overall rating "Very High", with hurricane "Very High" and inland flooding, hail, lightning and cold wave "Relatively High".

New York lead lines on Nov 15, 2026, from the raw file: 418,099 rows marked "Lead", 48,066 marked "GSLRR" (galvanized requiring replacement), and about 1.12 million marked unknown in two spellings. Queens alone has 117,997 lead rows, Buffalo 67,387, Brooklyn 67,339. The category field is spelled at least 27 ways, including spreadsheet errors such as `Err:508` and `#REF!`, and 889,385 rows are blank. Normalizing it is a real task with property tests. Some rows give only a street, not a house number, so the match must report street-level matches as such.

**Not confirmed yet.** Check these before building on them:
- Address-level lead inventories outside New York that answer queries (Norfolk, Virginia publishes one: https://data.norfolk.gov/d/62wx-9fci ; Chicago and others are unchecked).
- Radon: the EPA county radon zones (the Envirofacts table I tried does not exist) and each state's radon test-kit programme.
- NFIP flood insurance claims by ZIP code (my request returned 404; the dataset exists, but the URL was probably wrong).
- EPA Superfund sites near a point (the table name I tried was wrong).
- Which states require sellers to disclose flood history (the NRDC scorecard is the likely source).
- Free rivals that give address-level climate risk, such as First Street's Risk Factor (from memory, unchecked). The answer decides what we claim is new.

## Honesty rules (these become steering)

- A service line marked unknown is not safe and not lead: say "the water system has not yet identified it". A street-level match says so.
- The risk index describes the census tract, not the building. Ghost copy says "this tract" or "this county", never "your house", except for the flood zone, which is read at the point.
- Every number and date in model-written text must appear in the records returned for that address. This is property-tested, and text that fails is replaced by a plain template line.
- The app never says a home is safe. A quiet house reads "no high ratings on these records", with the list of what was checked.
- No accounts. Addresses are not stored beyond a short response cache. No personal data in logs.
- Every ghost links to its source record.

## Headline number (one real run)

First choice: from the New York inventory, after normalizing the categories, the number of service lines that are lead, galvanized needing replacement, or still unidentified, and how many of each. Second: using the full tract table of the risk index (December 2025 version), compute the share of US census tracts with at least one hazard rated "Relatively High" or "Very High". Compute it once, store the query and the result, and cite the dataset version. Do not guess the value before it is computed.

## Design

Costume-grade, mobile first. The house is drawn in code. Each ghost's form comes from its hazard: the flood ghost rises from the floorboards, the wildfire ghost is smoke at the eaves, the hurricane ghost pulls at the shutters. Motion explains the hazard and stops when reduced motion is requested. Type and copy are calm and plain. The spookiness is in the drawing, not the wording of the facts.

## Scope: about three days of Kiro work

| Spec | Feature |
|---|---|
| 01-address-to-records | Address to place to the four record sets (including the New York lead inventory and its category normalizer), with source links, timeouts, a 24-hour cache, and a clear message for each failure |
| 02-ghost-house | The drawn house, ghosts and quiet rooms, the source panel for each ghost, mobile and reduced-motion versions |
| 03-the-letter | The seller or landlord letter, built from the ghosts, with the number-and-date check on model text |
| 04-headline-and-deploy | The headline number, a live URL, a README a judge can follow |

Out of scope: accounts, saved searches, map tiles, paid data, anything claimed about a specific building beyond its flood zone, and any country other than the US.

## Stack (Kiro proposes the final design)

TypeScript. Next.js with server route handlers that call the federal APIs, since browsers cannot call most of them directly. Hosted on AWS Amplify. One model on Amazon Bedrock for the ghost lines and the letter; prefer the smallest Claude model that writes well, and look up the current Bedrock model id instead of guessing it. Vitest and fast-check for tests. Apache-2.0 licence.

## Not the same project as Unghost

The rules allow several entries only if each is "unique and substantially different" (Rules.md, Multiple Submissions). This repo shares no code, data, user or stack with Unghost: Unghost is Python over insurer and NPI records, while this is TypeScript over hazard records, for home buyers and renters.
