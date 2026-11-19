# Sources: what was verified

Checked on Nov 18, 2026, from Windows PowerShell with `Invoke-RestMethod` and `curl.exe`. No key, token or login was sent on any call. Field names below are exact.

Test addresses:

- 1300 Perdido St, New Orleans, LA 70112. This is the brief's test address.
- an address in a Buffalo ZIP code (kept out of the repository), marked Lead in the inventory (house number and street kept out of the repository). It was picked from the New York lead inventory with `upper(locality)='BUFFALO' AND sl_category='Lead'`. It is used only here and in data.md, never in fixtures.

## Part 1. The five sources in the brief

All five answered without a key.

### Census geocoder

- Call: `https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?address=<address>&benchmark=Public_AR_Current&vintage=Current_Current&layers=Census%20Tracts&format=json`
- Perdido St:
  - `matchedAddress` "1300 PERDIDO ST, NEW ORLEANS, LA, 70112";
  - x -90.076573245247, y 29.952439088887;
  - `GEOID` 22071013400, `STATE` 22, `COUNTY` 071, `TRACT` 013400.
  - This matches the brief.
- the Buffalo address:
  - `matchedAddress` the Buffalo address, in a Buffalo ZIP code (kept out of the repository; house number and street kept out too);
  - coordinates kept out of the repository;
  - `GEOID` its tract (kept out of the repository), in Erie County (36029).

### FEMA NFHL, layer 28 "Flood Hazard Zones"

- Call: `https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID&returnGeometry=false&f=json`
- Perdido St: `FLD_ZONE` "X", `ZONE_SUBTY` "AREA WITH REDUCED FLOOD RISK DUE TO LEVEE", `SFHA_TF` "F", `DFIRM_ID` "22071C".
- the Buffalo address: `FLD_ZONE` "X", `ZONE_SUBTY` "AREA OF MINIMAL FLOOD HAZARD", `SFHA_TF` "F", `DFIRM_ID` "36029C".
- Finding: my first call also asked for `EFF_DATE`. The service returned an error body with code 400 and the message "Failed to execute query." Layer 28 has no such field.
- The layer's fields, from `.../MapServer/28?f=json`: GFID, OBJECTID, DFIRM_ID, VERSION_ID, FLD_AR_ID, STUDY_TYP, FLD_ZONE, ZONE_SUBTY, SFHA_TF, STATIC_BFE, V_DATUM, DEPTH, LEN_UNIT, VELOCITY, VEL_UNIT, AR_REVERT, AR_SUBTRV, BFE_REVERT, DEP_REVERT, DUAL_ZONE, SOURCE_CIT, SHAPE and GlobalID.

### FEMA National Risk Index, census tracts

- Call: `https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query?where=TRACTFIPS%3D%2722071013400%27&outFields=*&returnGeometry=false&f=json`
- Perdido St: `NRI_VER` "December 2025", `RISK_RATNG` "Very High".
- The 18 hazard fields for Perdido St:

  | Field | Rating |
  |---|---|
  | AVLN_RISKR | Not Applicable |
  | CFLD_RISKR | Relatively Moderate |
  | CWAV_RISKR | Relatively High |
  | DRGT_RISKR | No Rating |
  | ERQK_RISKR | Relatively Moderate |
  | HAIL_RISKR | Relatively High |
  | HWAV_RISKR | Relatively Moderate |
  | HRCN_RISKR | Very High |
  | ISTM_RISKR | Very Low |
  | LNDS_RISKR | Very Low |
  | LTNG_RISKR | Relatively High |
  | IFLD_RISKR | Relatively High |
  | SWND_RISKR | Relatively Low |
  | TRND_RISKR | Relatively Low |
  | TSUN_RISKR | Insufficient Data |
  | VLCN_RISKR | Not Applicable |
  | WFIR_RISKR | Very Low |
  | WNTW_RISKR | Relatively Moderate |

  This matches the brief: hurricane is Very High, and inland flooding, hail, lightning and cold wave are Relatively High.
- the Buffalo address, its tract (kept out of the repository):
  - `NRI_VER` "December 2025", `RISK_RATNG` "Very Low";
  - `HRCN_RISKR` "Very Low", `IFLD_RISKR` "Very Low", `CWAV_RISKR` "Relatively Moderate", `WNTW_RISKR` "Relatively Moderate".

### OpenFEMA Disaster Declarations Summaries v2

- Call: `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$filter=fipsStateCode eq '22' and fipsCountyCode eq '071'&$select=disasterNumber,declarationType,incidentType,declarationTitle,declarationDate,incidentBeginDate&$orderby=declarationDate desc&$top=5&$count=true`
- Orleans Parish: `metadata.count` 39.
  - The latest row is disaster 3638, EM, Winter Storm, "SEVERE WINTER STORM", declared 2026-01-24.
  - The row before it is disaster 4817, DR, Hurricane, "HURRICANE FRANCINE", declared 2024-09-16.
- Erie County, NY (36, 029): `metadata.count` 27.
  - The latest row is disaster 4694, Snowstorm, declared 2023-03-15.

### New York State Lead Service Line Inventory (j63k-4n92)

- Metadata: `https://health.data.ny.gov/api/views/j63k-4n92.json`
  - name "New York State Lead Service Line Inventory";
  - `rowsUpdatedAt` 2026-10-06 14:34:14 UTC.
- Columns: locality, street_address, zip_code, state, lead_gooseneck_pigtail_or, current_public_side_sl, was_public_sl_material_ever, public_sl_material (the public-side verification method), public_sl_installation_or, public_sl_size, customer_sl_material, customer_sl_material_1 (the customer-side verification method), lead_solder_present, building_type, pou_or_poe_treatment_present, customer_sl_installation, customer_sl_size, sl_category, note and location (a point).
- Call: `https://health.data.ny.gov/resource/j63k-4n92.json?$where=upper(street_address)='<house number and street>' AND zip_code='<a Buffalo ZIP code (kept out of the repository)>'`
- Result: one row.
  - `sl_category` "Lead";
  - `customer_sl_material` "Lead including lead-lined";
  - `current_public_side_sl` "Copper";
  - `public_sl_installation_or` a recorded date (kept out of the repository), in the form YYYY-MM-DD.
- Findings that change the build:
  - There is no water system name and no PWSID column. The brief's deed step needs "the water system's name", and this dataset cannot supply it. See open question 1.
  - Installation dates use "0" when none was recorded. For example, `customer_sl_installation` is "0" on the Buffalo address's row.
  - Some rows hold a street with no house number, for example "OTHER RD" (a made-up street). Others hold a full address with the town inside `street_address`, for example "Other Rd; Othertown, NY 14202" (also made up). Real rows are kept out of the repository.
  - The `note` field can hold a utility location id, for example "Locid: 00000" (a made-up id; real ids are kept out of the repository, because any column can be searched).

## Part 2. The brief's "Not confirmed yet" list

### Address-level lead inventories outside New York

Norfolk, Virginia: confirmed.

- Metadata: `https://data.norfolk.gov/api/views/62wx-9fci.json`
  - name "LCRI Water Service Line Inventory";
  - rows updated 2026-11-18 09:04:51 UTC;
  - 71,278 rows.
- Query endpoint: `https://data.norfolk.gov/resource/62wx-9fci.json`. It is Socrata and needs no key.
- Fields: inventoryid, address, location, buildingtype, utilmaterial, utilinstalldate, utilsource, utilverified, utilverifmethod, utilverifdate, utilstatus, utilreplacedate, custmaterial, custinstalldate, custsource, custverified, custverifmethod, custverifdate, custstatus, custreplacedate, bothsidesstatus, x, y, ward and supward.
- `bothsidesstatus` counts:

  | Status | Rows |
  |---|---|
  | Non-Lead | 59,174 |
  | Unknown | 10,500 |
  | Galvanized Requiring Replacement | 1,376 |
  | Lead | 228 |

- The `address` field holds the house number and street only, for example "16 Other Ave" (a made-up address; real rows are kept out of the repository). There is no ZIP.

New York City DEP: found, and not in the brief.

- Metadata: `https://data.cityofnewyork.us/api/views/jqfp-uff7.json`
  - name "Lead Service Line Location Coordinates";
  - 856,912 rows;
  - updated 2026-01-30.
- Fields: the_geom (a tax lot multipolygon), objectid, tbbl, shape_area, shape_leng, address, material, record_ty and city_owned.
- An example `material` value is "Unknown - Lead Status Unknown".
- It needs no key. It overlaps the statewide inventory for New York City.

Chicago: not confirmed.

- The city's lookup tool, https://sli.chicagowaterquality.org/, searches one address at a time.
- I found no documented public query API.
- A Socrata catalog search on Nov 18, 2026 (`https://api.us.socrata.com/api/catalog/v1?q=lead service line inventory`) found no Chicago inventory dataset.
- The Grist, WBEZ and Inside Climate News map (https://github.com/Grist-Data-Desk/chi-pb) uses the city's inventory data. It serves that data from its own storage, so it is not an official source.

Others: the same catalog search found only New York State, Norfolk and New York City as address-level inventories on Socrata. Cincinnati (b4xq-u3su) lists private-side replacements, not an inventory. Utilities that publish only on ArcGIS or in PDFs were not checked.

### Radon

EPA county radon zones: confirmed.

- Source: EPA ORD map service `https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0`, layer "Radon Data". It is a Feature Layer with Query capability.
- Fields: STATEFP, COUNTYFP, CountyFIPS, CountyName, StateName, RegionName and `RadonZone`, among others.
- Call: `.../ROE_Radon/MapServer/0/query?geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`
- Results:
  - Orleans Parish (22071): `RadonZone` 3, `RegionName` 6;
  - Erie County, NY (36029): `RadonZone` 1, `RegionName` 2.
- The service description says it backs the Report on the Environment, Exhibit 2-56.
- Caution: EPA's page (https://www.epa.gov/radon/epa-map-radon-zones-and-supplemental-information) says the 1993 map should not be used to decide whether an individual home needs testing. It also says to test every home.

State radon test-kit programmes: not confirmed as data.

- The same EPA page lists each state's radon programme with contacts, by EPA region.
- It is an HTML page, not a queryable dataset.
- It mentions free kits only in some entries, for example New Mexico "while supplies last".
- No structured list of free or discounted kit programmes was found.

### NFIP flood insurance claims by ZIP

Confirmed. The brief's 404 came from the old URL.

- Current endpoint: `https://www.fema.gov/api/open/v3/NfipClaims`, dataset "NFIP Redacted Claims", version 3.
- The URL comes from the OpenFEMA dataset catalog, `https://www.fema.gov/api/open/v1/DataSets?$filter=name eq 'NfipClaims'`, field `webService`.
- Catalog details: `recordCount` 2,731,064, `lastRefresh` 2026-08-04, data dictionary https://www.fema.gov/openfema-data-page/nfip-redacted-claims-v3.
- `https://www.fema.gov/api/open/v2/FimaNfipClaims` returned HTTP 404 on Nov 18, 2026.
- Call: `.../v3/NfipClaims?$filter=reportedZipCode eq '70112'&$top=2&$count=true`
  - `metadata.count` 1,183;
  - with `and yearOfLoss ge 2015`, the count is 181.
- Fields include reportedZipCode, countyCode, censusGeoid (12 digits, a block group, for example "220710134003"), latitude and longitude (rounded to one decimal, for example 30 and -90.1), yearOfLoss, dateOfLoss, amountPaidOnBuildingClaim, amountPaidOnContentsClaim, buildingDamageAmount, causeOfDamage, floodZoneCurrent and floodEvent.
- Filtered calls through PowerShell sometimes dropped the connection. The same call with `$top=2&$count=true` and a 110 second timeout succeeded.

### EPA Superfund sites near a point

Confirmed.

- Source: EPA Facility Registry Service layer `https://geodata.epa.gov/arcgis/rest/services/OEI/FRS_INTERESTS/MapServer/22`, "SEMS_NPL", a Feature Layer.
- Call: `.../MapServer/22/query?geometry=-90.076573245247,29.952439088887&geometryType=esriGeometryPoint&inSR=4326&distance=5&units=esriSRUnit_StatuteMile&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`
- Result: one site within 5 miles of Perdido St.
  - `PRIMARY_NAME` "AGRICULTURE STREET LANDFILL";
  - `ACTIVE_STATUS` "CURRENTLY ON THE FINAL NPL";
  - `INTEREST_TYPE` "SUPERFUND NPL";
  - `PGM_SYS_ID` "LAD981056997";
  - `FAC_URL` is an FRS detail link.
- Fields include REGISTRY_ID, PRIMARY_NAME, LOCATION_ADDRESS, CITY_NAME, COUNTY_NAME, FIPS_CODE, STATE_CODE, POSTAL_CODE, LATITUDE83, LONGITUDE83, ACTIVE_STATUS, INTEREST_TYPE, FAC_URL and PGM_SYS_ID.
- The layer's description says it holds sites proposed for or on the NPL, and sites in screening and assessment. Filter on `ACTIVE_STATUS` before calling a site "Superfund".

### Which states require sellers to disclose flood history

Partly confirmed.

- NRDC's scorecard is at https://www.nrdc.org/resources/how-states-stack-flood-disclosure.
- It was first published Aug 19, 2024, and has been updated since.
- It defines grades from A to F. F means no statutory or regulatory requirement to disclose flood risk or past flood damage.
- The page says more than one third of states have no such requirement.
- The state-by-state grades sit in an embedded interactive map. They were not in the fetched page text, so I could not extract them.
- An NRDC release names ten states that enacted or improved laws since 2018: Florida, Hawaii, Maine, New Hampshire, New Jersey, New York, North Carolina, South Carolina, Texas and Vermont (https://www.nrdc.org/press-releases/nrdc-scorecard-more-states-protect-homebuyers-requiring-flood-disclosure).
- NRDC says its information is not legal advice and may not reflect current law.
- Content was rephrased for compliance with licensing restrictions.

### Free rivals with address-level climate risk

Partly confirmed.

- First Street (Risk Factor) scores flood, fire, wind and heat per property from 1 to 10.
- Its FAQ says full reports are visible only to members who unlock a property, through a 7 day free trial or a purchase. Summary scores are free on its public site (https://help.firststreet.org/hc/en-us/articles/9680350042903-First-Street-FAQ).
- Realtor.com shows wildfire, flood, air quality, heat and wind risk on listings (https://www.realtor.com/environmental-risk).
- Redfin also shows these risks, using First Street data (https://www.redfin.com/guides/climate-change-housing-impact/methodology).
- Zillow: the reports conflict, so this is unconfirmed.
  - RISMedia reported on Dec 2, 2025 that Zillow removed its climate risk scores.
  - A Zillow note from about Feb 2026 says climate risk information appears again, in an updated format, on listing pages (https://www.zillow.com/news/climate-risk-product-update/).
  - I did not check a live Zillow listing.
- None of these rivals showed lead service line status, OpenFEMA disaster history or a letter to the seller in the pages checked. This is a reading of their product pages, not a full survey.
- Content was rephrased for compliance with licensing restrictions.
