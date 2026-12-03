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
  - coordinates kept out of the repository, because at that precision they locate the house;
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

## Part 3. Checks for spec 01 (Nov 18, 2026, second session)

Run after the step 1 answers. No key, token or login was sent on any call.

### Source 6: EPA community water system service area boundaries

Confirmed. It answers without a key.

- EPA page: https://www.epa.gov/ground-water-and-drinking-water/community-water-system-service-area-boundaries. Its "Community Water System Feature Service" link points to the service below.
- Feature service: `https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer`, one layer, id 0, named "Final".
- ArcGIS item 80c6912ef14f46e480f5afd807767b4b, "Community Water Service Area Boundaries", owner ahall05_EPA, public, modified 2026-05-29.
- Layer 0 is a Feature Layer with capabilities "Query,Extract", `maxRecordCount` 2000 and 44,615 features.
- Fields: OBJECTID, Original_Data_Provider, Data_Provider_Type, Data_Source, PWSID, PWS_Name, Primacy_Agency, Pop_Cat_5, Population_Served_Count, Service_Connections_Count, Model_Method, Service_Area_Type, Symbology_Field, Modification_Method, Feature_Type, Method_Details, Verification_Status, Detailed_Facility_Report, Original_Data_Created_Date, Confirmed, Area_SqKM, Shape__Area and Shape__Length.
- `Symbology_Field` has two values: "Modeled" and "System Sourced".
- Call: `.../Water_System_Boundaries/FeatureServer/0/query?geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=PWSID,PWS_Name,Symbology_Field,Data_Provider_Type,Population_Served_Count,Detailed_Facility_Report&returnGeometry=false&f=json`
- Results:

  | Point | Features | PWSID | PWS_Name | Symbology_Field |
  |---|---|---|---|---|
  | 1300 Perdido St | 1 | LA1071009 | NEW ORLEANS CARROLLTON WW | System Sourced |
  | 65 Niagara Sq, Buffalo (City Hall) | 1 | NY1400422 | BUFFALO WATER AUTHORITY | System Sourced |
  | the Buffalo address marked Lead | 1 | NY1400443 | ECWA DIRECT | System Sourced |

- `Detailed_Facility_Report` is an ECHO link, for example `https://echo.epa.gov/detailed-facility-report?fid=LA1071009&sys=SDWIS`.
- Finding: the inventory row for the Buffalo address gives locality "BUFFALO", but the boundary layer puts the point in ECWA DIRECT (Erie County Water Authority), not Buffalo Water Authority. The point is near the city line. This is why the wording must be "the water system that likely serves this address".
- EPA's page says the modeled boundaries are estimates, not exact service areas. It also says a point may fall in no boundary, for example on a private well.
- Polygons may overlap, so a point can return more than one feature. Both test points returned one.

### NY inventory: every sl_category spelling

- Call: `https://health.data.ny.gov/resource/j63k-4n92.json?$select=sl_category,count(*) as n&$group=sl_category&$order=n DESC&$limit=500`
- 27 distinct values, counting blank as one. The total is 5,863,097 rows.

  | sl_category (exact) | Rows |
  |---|---|
  | Non-Lead | 3,382,706 |
  | (blank) | 889,385 |
  | Unknown | 882,855 |
  | Lead | 418,099 |
  | Unknown - Lead Status Unknown | 237,857 |
  | GSLRR | 48,066 |
  | Err:508 | 3,163 |
  | non lead | 240 |
  | Non-lead | 177 |
  | non-Lead | 151 |
  | Non lead | 89 |
  | copper | 77 |
  | UNKNOWN-SL | 59 |
  | plastic | 47 |
  | non-lead | 28 |
  | no service | 24 |
  | unknown | 23 |
  | unknown SL | 16 |
  | no serv. | 13 |
  | Non -Lead | 11 |
  | n.s. | 5 |
  | lead | 1 |
  | Copper | 1 |
  | no.serv. | 1 |
  | #REF! | 1 |
  | un?known | 1 |
  | leads | 1 |

- "Unknown" plus "Unknown - Lead Status Unknown" is 1,120,712 rows. This matches the brief's "about 1.12 million marked unknown in two spellings".

### Source 7: EPA radon zones by county

- Layer: `https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0` (see Part 2).
- `RadonZone` distinct values: 1, 2 and 3 (`returnDistinctValues=true`). The layer has 3,234 county features.
- Query by county instead of by point: `.../MapServer/0/query?where=CountyFIPS='22071'&outFields=CountyFIPS,CountyName,StateName,RadonZone&returnGeometry=false&f=json` returned Orleans, LOUISIANA, `RadonZone` 3.

### Source 8: NFIP claims by ZIP, count and years

- OpenFEMA ignored `$apply=groupby(...)` on `v3/NfipClaims`. It returned unfiltered rows with an empty filter. Grouping must be done by us.
- Working call: `https://www.fema.gov/api/open/v3/NfipClaims?$filter=reportedZipCode eq '70112'&$select=yearOfLoss&$top=1000&$skip=<n>&$count=true`
- ZIP 70112: 1,183 rows in two pages, 42 distinct years from 1978 to 2026. The years with the most claims were 2005 (442), 1995 (120) and 2019 (112).
- Timing for one page varied from 0.1 s to 2.9 s. Two pages once took 11.8 s. A count-only call took 5.6 s. The claims source cannot share the 5 second record budget reliably.

### Hook payloads

- The guard hook ran on this session's own tool calls. The trace log shows the PreToolUse input keys: session_id, hook_event_name, cwd, tool_name and tool_input. This matches the sister repo's report.
- PostTaskExec and PostFileSave payloads have not been seen first-hand yet.

## Part 4. Checks for the spec 01 design (Nov 18, 2026, third session)

### Census geocoder: the Counties layer

- Call: the source 1 call with `layers=Census Tracts,Counties`.
- Perdido St: `geographies` holds "Counties" and "Census Tracts". `Counties[0]` gives `GEOID` "22071", `NAME` "Orleans Parish", `BASENAME` "Orleans", `LSADC` "15", `STATE` "22", `COUNTY` "071".
- The same match also holds `addressComponents`: zip, streetName, preType, city, preDirection, suffixDirection, fromAddress, state, suffixType, toAddress, suffixQualifier and preQualifier. For Perdido St: `zip` "70112", `streetName` "PERDIDO", `suffixType` "ST". `fromAddress` and `toAddress` ("1200" and "1416") are the range of the address segment, not the house number.

### National Risk Index: hazard names

The layer's own field aliases (`.../National_Risk_Index_Census_Tracts/FeatureServer/0?f=json`) name the 18 hazards. Each alias reads "<name> - Hazard Type Risk Index Rating":

| Field | Name |
|---|---|
| AVLN_RISKR | Avalanche |
| CFLD_RISKR | Coastal Flooding |
| CWAV_RISKR | Cold Wave |
| DRGT_RISKR | Drought |
| ERQK_RISKR | Earthquake |
| HAIL_RISKR | Hail |
| HWAV_RISKR | Heat Wave |
| HRCN_RISKR | Hurricane |
| ISTM_RISKR | Ice Storm |
| LNDS_RISKR | Landslide |
| LTNG_RISKR | Lightning |
| IFLD_RISKR | Inland Flooding |
| SWND_RISKR | Strong Wind |
| TRND_RISKR | Tornado |
| TSUN_RISKR | Tsunami |
| VLCN_RISKR | Volcanic Activity |
| WFIR_RISKR | Wildfire |
| WNTW_RISKR | Winter Weather |

The layer also has `COUNTY` (alias "County Name") and `COUNTYTYPE` (alias "County Type"). Their values were not checked.

### The client IP behind Amplify Hosting

- Amazon CloudFront: when a viewer request already has an `X-Forwarded-For` header, CloudFront appends the address it got from the TCP connection to the end of that header. Otherwise it adds the header with that one address. Source: [Request and response behavior for custom origins](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html), section "Client IP addresses".
- The same page says load balancers, firewalls, reverse proxies and API Gateway may append their own hop after CloudFront's entry.
- Amplify Hosting: I found no Amplify page that says which hops sit between CloudFront and the compute that runs the route, or what they add to `X-Forwarded-For`. An AWS blog post says Amplify Hosting forwards CloudFront headers, including `cloudfront-viewer-*` headers ([CDN caching improvements](https://aws.amazon.com/blogs/mobile/cdn-caching-improvements-for-better-app-performance-with-aws-amplify-hosting/)). CloudFront documents `CloudFront-Viewer-Address` as the viewer's IP and source port ([Add CloudFront request headers](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/adding-cloudfront-headers.html)). A blog post is not documentation, so this is not relied on.
- Status: not confirmed for Amplify Hosting. Spec 01 uses the last `X-Forwarded-For` entry. Check on the deployed app in spec 04.
- Content was rephrased for compliance with licensing restrictions.

### Amplify Hosting and Next.js

- [Amplify support for Next.js](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html) says Amplify Hosting compute supports Next.js 12 through 15. The latest Next.js on npm on Nov 18, 2026 was 16.4.6.
- The same page lists as unsupported: Edge API Routes, Next.js streaming, and running code after a response with `unstable_after`.
- So work started by a request cannot be relied on to finish after that request's response is sent.

## Part 5. County names and county codes (Nov 18, 2026, fourth session)

### Counties layer NAME endings

Call: `https://geocoding.geo.census.gov/geocoder/geographies/coordinates?x=<x>&y=<y>&benchmark=Public_AR_Current&vintage=Current_Current&layers=Counties&format=json`, at public city-centre points (no street address was sent).

| Point | GEOID | NAME | Last word | Scope word |
|---|---|---|---|---|
| Buffalo, NY | 36029 | Erie County | County | this county |
| Brooklyn, NY | 36047 | Kings County | County | this county |
| New Orleans, LA | 22071 | Orleans Parish | Parish | this parish |
| Fairbanks, AK | 02090 | Fairbanks North Star Borough | Borough | this borough |
| Juneau, AK | 02110 | Juneau City and Borough | Borough | this borough |
| Richmond, VA | 51760 | Richmond city | city | this city |
| Carson City, NV | 32510 | Carson City | City | this city |
| Anchorage, AK | 02020 | Anchorage Municipality | Municipality | this area |
| Bethel, AK | 02050 | Bethel Census Area | Area | this area |
| San Juan, PR | 72127 | San Juan Municipio | Municipio | this area |
| Washington, DC | 11001 | District of Columbia | Columbia | this area |
| Hartford, CT | 09110 | Capitol Planning Region | Region | this area |

The last word is compared without regard to letter case, so "Carson City" gives "this city".

### Radon layer: county codes without a leading zero

- `where=STATEFP='09'` on `ORD/ROE_Radon/MapServer/0` returned 8 Connecticut counties with `CountyFIPS` such as "9003" (Hartford), not "09003". The same holds for `CNTYIDFP`.
- `where=CountyFIPS='09003'` and `where=CountyFIPS='09110'` both returned no feature.
- A point query at Hartford returned `CountyFIPS` "9003", `CountyName` "Hartford", `RadonZone` 3.
- So a query by five-digit county FIPS fails for every state whose FIPS code starts with 0 (01 to 09), and for Connecticut's planning regions. A point query works in both cases. Spec 01 queries the radon layer by point.

### Connecticut: planning regions and old counties

- The geocoder gives Connecticut planning regions (Hartford is in 09110, "Capitol Planning Region").
- The National Risk Index uses them too: tract 09110502100 answered with `STCOFIPS` "09110", `COUNTY` "Capitol".
- OpenFEMA Disaster Declarations Summaries does not: `fipsStateCode eq '09' and fipsCountyCode eq '110'` returned `metadata.count` 0, while `fipsCountyCode eq '003'` (Hartford County) returned 30, the latest on 2024-10-24 with `designatedArea` "Hartford (County)(in PMSA 1170,3280,5440)".
- So for Connecticut, a disaster query by the geocoder's county code would wrongly read as "no declarations". Spec 01 skips that source for state "09" with a plain message.

## Part 6. Calls from a browser (Dec 3, 2026)

Checked on Dec 3, 2026 with curl, sending `Origin: https://usv240.github.io` and no key, for the test address 1300 Perdido St, New Orleans, LA 70112, its point, tract and parish. A browser can read a GET response from another site only when the response carries `Access-Control-Allow-Origin` for the page's origin or `*`. These calls send no custom header, so the browser sends no preflight request.

| Source | HTTP status | `Access-Control-Allow-Origin` | From a browser |
|---|---|---|---|
| 1 Census geocoder, `format=json` | 200 | none | no |
| 1 Census geocoder, `format=jsonp&callback=<name>` | 200, `Content-Type: application/javascript` | none (not needed for a script tag) | yes, as a script |
| 2 FEMA NFHL layer 28 | 200 | the sent origin, echoed | yes |
| 3 FEMA National Risk Index | 200 | `*` | yes |
| 4 OpenFEMA disaster declarations v2 | 200 | `*` | yes |
| 5 New York inventory rows | 200 | `*` | yes |
| 5 New York inventory metadata (`api/views/j63k-4n92.json`) | 200 | `*` | yes |
| 6 EPA water system boundaries | 200 | `*` | yes |
| 7 EPA radon zones | 200 | the sent origin, echoed | yes |
| 8 OpenFEMA NFIP claims v3 | 200 | `*` | yes |

Findings:

- The geocoder sends no CORS header, so `fetch` from a page cannot read it. It does answer `format=jsonp` with the reply wrapped in the named callback (2,034 bytes for the test address, callback name at byte 501). The static site loads it with a script tag. That is not a proxy: the browser calls census.gov directly.
- A script tag runs what census.gov sends. The page accepts only a reply that calls the one callback name it made for that request, and it keeps no data in the callback beyond the parsed object.
- Every other source answers a browser directly.
- A browser cannot set `User-Agent`. Calls from the static site go without the descriptive one in data.md. Calls from the server version keep it.
- So the static site on GitHub Pages can read all eight sources. Only the model step on Amazon Bedrock needs the server, because it needs AWS credentials.

## Part 7. Facts cited on the page, and the lead service line layers (Dec 3, 2026)

The first section is not a record source. The page cites it as a plain line with a link, and reads nothing from it at lookup time. The sections after it record source 9, the nearby lead service line counts (spec 06 requirement 2), and the population figures on the page.

### EPA: service line inventories (Lead and Copper Rule Revisions)

- Page: `https://www.epa.gov/ground-water-and-drinking-water/revised-lead-and-copper-rule`, read on Dec 3, 2026 with no key.
- It says EPA's guidance helps water systems "comply with the Lead and Copper Rule Revisions requirement to prepare and maintain an inventory of service line materials by October 16, 2024."
- The page line: "EPA rules required water systems to prepare and maintain an inventory of service line materials by October 16, 2024." It sits on the first screen and in the basement card for an address outside New York State (spec 02 criteria 1.6 and 3.11).

### Source 9: lead service line counts within 250 meters (spec 06)

Re-checked on Dec 3, 2026 for spec 06 task 2, after the research in `docs/research/lsl-sources.md`. Client: Node `fetch`, User-Agent `what-haunts-this-house source check (Kiroween 2026; https://github.com/usv240/what-haunts-this-house)`, header `Origin: https://usv240.github.io`, at most one request per 1.1 seconds to any host, no key, token, cookie or login.

- Each statistics call was made at a city hall point (or the city and county building), geocoded with the Census geocoder (`/geocoder/locations/onelineaddress`). The points were kept in memory and are written nowhere. Below they are `<x>,<y>`.
- Only count queries were sent to an inventory layer: `outStatistics` with `groupByFieldsForStatistics` and `returnGeometry=false`. No row, no `outFields` and no geometry was requested.
- The statistics call, for every layer, with `<layer>`, `<field>` and the OID field `OBJECTID`:

```
<layer>/query?where=1%3D1&geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&distance=250&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=<field>&returnGeometry=false&f=json
```

- The population call, for every system, on EPA's water system boundaries layer (the same layer as source 6), with `<PWSID>`:

```
https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query?where=PWSID%3D'<PWSID>'&outStatistics=%5B%7B%22statisticType%22%3A%22sum%22%2C%22onStatisticField%22%3A%22Population_Served_Count%22%2C%22outStatisticFieldName%22%3A%22pop%22%7D%2C%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22PWSID%22%2C%22outStatisticFieldName%22%3A%22systems%22%7D%5D&returnGeometry=false&f=json
```

Decoded, its `outStatistics` is `[{"statisticType":"sum","onStatisticField":"Population_Served_Count","outStatisticFieldName":"pop"},{"statisticType":"count","onStatisticField":"PWSID","outStatisticFieldName":"systems"}]`. Each reply had `systems` 1.

- The last update is the layer's `editingInfo.lastEditDate` from `<layer>?f=json`, converted to a UTC date, or, when the layer has none, the date named in the row.
- The lookup page is the system's own page or map where a visitor can find the line for one address. Each was fetched on Dec 3, 2026 and answered HTTP 200.

| PWSID | System | Layer | Class field or fields | OID | Statistics at the city hall point, 250 m (HTTP 200 each) | CORS | Last update | Lookup page for the visitor | Population served (EPA, `pop`) |
|---|---|---|---|---|---|---|---|---|---|
| PA1510001 | Philadelphia Water Department | `https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0` | `SLClass` | `OBJECTID` | Galvanized 8; Lead 40; Non-Lead 1981; Unknown 615. Total 2644 | `*` | layer last edited 2026-11-28 | `https://water.phila.gov/service-line/` (title "Service Line Material Map", Philadelphia Water Department) | 1,600,000 |
| TX0150018 | San Antonio Water System | `https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0` | `sys_mat` (system side), `cus_mat` (customer side) | `OBJECTID` | `sys_mat`: Non-Lead 150; Unknown 53. `cus_mat`: Non-Lead 31; Unknown 172. Total 203 on each side | echo | no `editingInfo`; the system's LastUpdated table (`https://services.arcgis.com/g7IVOf0Gf9OkqkzV/arcgis/rest/services/InventoryUpdated_view/FeatureServer/0`, fields `Updated` and `Lang`, no address data) says "June 2026"; the layer item was modified 2024-10-04 | `https://experience.arcgis.com/experience/1204c39bf0234d54ad74e4a2ae4c4269/` (the system's Water Service Line Inventory Map; no other lookup page is listed in lsl-sources.md) | 1,999,472 |
| TX0570004 | Dallas Water Utilities | `https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0` | `bothsidesstatus` | `OBJECTID` | Non-Lead 235; Unknown 451. Total 686 | `*` | layer last edited 2026-12-02 | `https://dallascityhall.com/departments/waterutilities/Pages/Lead-and-Copper-.aspx` (title "Water Utilities, Lead and Copper"; it links to the map) | 1,356,479 |
| CO0116001 | Denver Water | `https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0` | `lsli_final_lead_cat` | `OBJECTID` | "Confirmed lead service line; included in the Lead Reduction Program." 11; "No lead service line. Not included in Lead Reduction Program." 450; "Unknown; likely to have lead service line. Included in the Lead Reduction Program." 88; "Unknown; unlikely to have lead service line. Not included in the Lead Reduction Program." 4. Total 553 | `*` | layer last edited 2026-11-10 (layer name "LSLI_20261109") | `https://experience.arcgis.com/experience/26531bf694514f75806ab04f2d236647` (the system's "Lead Service Line Inventory - LCRR" map; no other lookup page is listed in lsl-sources.md) | 1,287,000 |
| MI0001800 | Detroit Water and Sewerage Department | `https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0` | `FEDERALCLASSIFICATION` | `OBJECTID` | Lead Status Unknown 47; Non-Lead 2. Total 49 | echo | no `editingInfo`; the service item (`https://www.arcgis.com/sharing/rest/content/items/785ae3fe403c46e48434c9f3108f9c10?f=json`, "Water Service Lines (Public)") was modified 2026-03-11 | `https://experience.arcgis.com/experience/bad3aa3323f94e4daa11f2a7f9ebfe4c` (the department's "Service Line Materials Inventory - Public Viewer"; no other lookup page is listed in lsl-sources.md) | 633,218 |
| DC0000002 | DC Water | `https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1` | `Display_Category` | `OBJECTID` | Suspected Non-Lead 4; Verified Non-Lead 21. Total 25 | echo | MapServer, no `editingInfo`; the web map item `95c030f1bfdd4eada6108686a0e99425` ("DC Water Service information") was modified 2026-10-02 | `https://www.dcwater.com/resources/open-data-portal/service-line-materials-dashboard` (title "Service Line Materials Dashboard") | 632,323 |
| PA5020038 | Pittsburgh Water | `https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0` | `FinalReportedMaterialPublic` (system side), `FinalReportedMaterialPrivate` (customer side) | `OBJECTID` | Public: Abandoned_Lead 1; Lead 33; NonLead 590; Unknown 249. Private: Abandoned_Unknown 2; Galvanized 10; Lead 86; NonLead 692; Unknown 83. Total 873 on each side | `*` | layer last edited 2026-10-29 | `https://www.pgh2o.com/your-water/community-lead-response` (title "Community Lead Response"; it links to the map) | 520,000 |

Each reply holds only `fields`, the group value and `n` for each class, with no address, row or geometry. The totals agree with the research run on the same day for Philadelphia, San Antonio (`cus_mat`), Dallas, Denver, Detroit, DC Water and Pittsburgh (`FinalReportedMaterialPrivate`).

Population of the seven covered systems: 1,600,000 + 1,999,472 + 1,356,479 + 1,287,000 + 633,218 + 632,323 + 520,000 = 8,028,492. The same layer with `where=PWSID IN ('PA1510001','TX0150018','TX0570004','CO0116001','MI0001800','DC0000002','PA5020038')` and the same `outStatistics` returned `{"pop":8028492,"systems":7}`.

#### The ArcGIS error body

The same statistics call on the Philadelphia layer with `groupByFieldsForStatistics=NoSuchField` returned HTTP 200 with `{"error":{"code":400,"message":"","details":["Unable to perform query. Please check your parameters."]}}`. So the adapter checks the body for `error`, as for every ArcGIS call.

#### Fixtures recorded from these calls

Saved under `fixtures/lsl-nearby/`, statistics replies only:

- `philadelphia-slclass.json`: Philadelphia, `SLClass`, with a Lead class (40).
- `san-antonio-sys-mat.json` and `san-antonio-cus-mat.json`: a two-sided system.
- `pittsburgh-public.json` and `pittsburgh-private.json`: a two-sided system with Lead classes on both sides.
- `dc-few.json`: DC Water, `Display_Category`, total 1. The point was on the Washington Monument grounds, public land; it is not saved.
- `error-body.json`: the error body above.

### New York: the population served by community water systems

- Call: the boundaries layer above with `where=PWSID LIKE 'NY%'` and the same `outStatistics`:

```
https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query?where=PWSID%20LIKE%20'NY%25'&outStatistics=%5B%7B%22statisticType%22%3A%22sum%22%2C%22onStatisticField%22%3A%22Population_Served_Count%22%2C%22outStatisticFieldName%22%3A%22pop%22%7D%2C%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22PWSID%22%2C%22outStatisticFieldName%22%3A%22systems%22%7D%5D&returnGeometry=false&f=json
```

- Result, Dec 3, 2026: HTTP 200, `{"pop":18094875,"systems":1791}`. So 1,791 New York community water systems in the layer list 18,094,875 people served in all.
- This is a sum of each system's own `Population_Served_Count`. A person served by two systems counts twice, so it is not a count of New York residents.
