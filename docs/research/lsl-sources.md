# Lead service line inventories outside New York: keyless sources checked

Research run: Dec 3, 2026. Every endpoint, field, value and count below comes from a request made in this run. Nothing here is copied from a search snippet or from memory.

## How the checks were made

- Client: PowerShell `Invoke-WebRequest`, User-Agent `what-haunts-this-house research (Kiroween 2026)`, request header `Origin: https://usv240.github.io`, at most one request per 1.1 seconds.
- No key, token, cookie or login was sent to any source.
- Privacy: only count queries were run against inventory layers (`returnCountOnly=true`, or `outStatistics` with `groupByFieldsForStatistics`). Field names came from layer metadata (`?f=json`). No row with an address, house number, parcel id, account id or coordinates was requested.
- Distance tests were run only at a city hall or a city and county building, geocoded with the Census geocoder (`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=...&benchmark=Public_AR_Current&format=json`). The coordinates were kept in memory and are written below as `<x>,<y>`.
- CORS: the value of the `Access-Control-Allow-Origin` reply header to a GET with the Origin header above. "echo" means the server returned `https://usv240.github.io`. "*" means it returned `*`. Both let the static site read the reply.
- Population served: EPA Water System Boundaries, `https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query`, field `Population_Served_Count`.
- Layer last edit date: `editingInfo.lastEditDate` from the layer metadata, converted from epoch milliseconds to a UTC date.

### Query templates

Every group-by count used this form. Only the layer URL, the OID field and the group field change.

```
<layer>/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22<OID>%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=<field>&returnGeometry=false&f=json
```

Decoded, `outStatistics` is `[{"statisticType":"count","onStatisticField":"<OID>","outStatisticFieldName":"n"}]`.

Every total used `<layer>/query?where=1%3D1&returnCountOnly=true&f=json`.

Every distance count used this form, with 250 meters:

```
<layer>/query?where=1%3D1&geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&distance=250&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outStatistics=<same as above>&groupByFieldsForStatistics=<field>&returnGeometry=false&f=json
```

Every EPA point lookup used this form:

```
https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query?geometry=<x>,<y>&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=PWSID,PWS_Name,Population_Served_Count,Symbology_Field&returnGeometry=false&f=json
```

In the result tables, `(blank)` means the group value came back null or empty.

## Privacy warning for any future code

Every inventory layer below also holds street addresses and point geometry. Some hold more:

- Dallas: `accountid`.
- Newark: `Account`.
- Philadelphia: `PARCELID`.
- Detroit: `PARCELNUMBER`.
- Boston (failed candidate): `CUSTOMERNUMBER`.

Code in this project must send only `outStatistics` or `returnCountOnly` queries with `returnGeometry=false`. It must never ask for `outFields=*` or for a row.

---

## 1. DC Water (District of Columbia)

- Publisher: District of Columbia Water and Sewer Authority (DC Water).
- Map page: `https://geo.dcwater.com/Lead/`. It is an Experience Builder app. Its `cdn/3/config.json` names web map item `95c030f1bfdd4eada6108686a0e99425` ("DC Water Service information", owner portal DCWater.maps.arcgis.com, public, modified 2026-10-02). That web map uses the service below.
- Service: `https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer`. Layers: 0 "Premise Material Status - LPRAP", 1 "Premise Material Status", 2 "Property Line".
- Layer used: `https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1`. Point layer. OID `OBJECTID`. maxRecordCount 2000. `supportsStatistics` true. `supportsQueryWithDistance` true.
- Material fields: `Display_Category` (whole line), `Pub_Display_Category`, `Priv_Display_Category`, `PublicServiceMaterialType`, `PrivateServiceMaterialType`.
- Last update: this is a MapServer layer. Its metadata has no `editingInfo`, so no edit date is given. The web map item was modified 2026-10-02.
- Licence or terms: the service and the web map item show no licence text.
- CORS: echo.

| Request | Result |
|---|---|
| `.../MapServer/1/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":120446}` |
| group by `Display_Category` | Verified Non-Lead 61466; Suspected Non-Lead 45676; No Information 8257; Suspected Lead 3354; Verified Lead 1687; (blank) 6. Sum 120446 |
| group by `Pub_Display_Category` | Verified Non-Lead 71485; Suspected Non-Lead 37023; No Information 7016; Suspected Lead 3359; Verified Lead 1563. Sum 120446 |
| group by `Priv_Display_Category` | Verified Non-Lead 61984; Suspected Non-Lead 45793; No Information 7943; Suspected Lead 3767; Verified Lead 959. Sum 120446 |
| group by `PublicServiceMaterialType` | Copper 92045; Non-Lead 7887; Brass 7351; No Information 7061; Lead 4391; Brass and Copper 868; Lead and Copper 295; Ductile Iron 270; Iron and Copper 105; Galvanized Iron 82; Cast Iron 35; Lead and Brass 33; Lead and Galvanized Iron 14; Galvanized Iron and Brass 8; Galvanized Iron with Lead 1 |
| group by `PrivateServiceMaterialType` | Copper 87417; Non-Lead 12857; No Information 7937; Brass 7080; Lead 4529; Plastic 200; Galvanized Iron 170; Ductile Iron 150; Brass and Copper 53; Galvanized Iron with Lead 14; Cast Iron 10; Copper Pipe and Plastic 10; Lead and Copper 9; Galvanized Iron and Copper 6; Galvanized Iron and Brass 2; Lead and Brass 1; Lead and Galvanized Iron 1 |
| distance 250 m at the John A. Wilson Building (DC city hall) point, group by `Display_Category` | Verified Non-Lead 21; Suspected Non-Lead 4. Total 25 |
| EPA point lookup at the same point | `{"PWSID":"DC0000002","PWS_Name":"D.C. WATER AND SEWER AUTHORITY","Population_Served_Count":632323,"Symbology_Field":"System Sourced"}`, CORS `*` |

Full group-by URL used for `Display_Category`:
`https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=Display_Category&returnGeometry=false&f=json`

Note: `Display_Category` has no galvanized class. Galvanized pipe shows only in the two material type fields.

---

## 2. Pittsburgh Water (PWSA), Pennsylvania

- Publisher: Pittsburgh Water and Sewer Authority (Pittsburgh Water).
- Map page: `https://www.pgh2o.com/your-water/community-lead-response` links to `https://pwsa.maps.arcgis.com/apps/webappviewer/index.html?id=9d7352ef7f694c8eb5f703a3e0955fda`. That app uses web map `1aae14d661b94ba0906aaba0d0f9108f` ("PGH2O Lead Service Line Map", modified 2026-09-02), which uses the layer below.
- Layer: `https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0` ("Water_Service_Line_Material"). Item `2fa4b628b8e54dc08cde81eb701f42cd`, public. Point layer. OID `OBJECTID`. maxRecordCount 1000. Statistics and distance supported. Native spatial reference wkid 102729 (latest 2272, Pennsylvania South, feet).
- Material fields: `FinalReportedMaterialPublic`, `FinalReportedMaterialPrivate`, `PublicSide_PrivateSide` (both, as "public | private").
- Last edit: `editingInfo.lastEditDate` 2026-10-29 (19:05 UTC).
- Licence or terms: none shown on the service or item.
- CORS: `*`.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":80869}` |
| group by `FinalReportedMaterialPublic` | NonLead 68027; Unknown 7812; Lead 4993; Abandoned_Lead 18; Abandoned_Unknown 17; Galvanized 2. Sum 80869 |
| group by `FinalReportedMaterialPrivate` | NonLead 65182; Lead 8864; Unknown 3639; Galvanized 2788; Abandoned_Lead 194; Abandoned_Unknown 186; Abandoned_Galvanized 11; Abandoned_NonLead 5. Sum 80869 |
| group by `PublicSide_PrivateSide` | 31 combinations. Largest: NonLead, NonLead 62105; Unknown, Lead 3172; Lead, Lead 2890; NonLead, Lead 2801; Unknown, NonLead 2381; NonLead, Unknown 1751; Unknown, Unknown 1642; Lead, Galvanized 1151; NonLead, Galvanized 1044. Sum 80869 |
| distance 250 m at the City-County Building point, group by `FinalReportedMaterialPrivate` | NonLead 692; Lead 86; Unknown 83; Galvanized 10; Abandoned_Unknown 2. Total 873 |
| distance check, same point, `PublicSide_PrivateSide` | 10 m: 2; 50 m: 51; 500 m: 4961; 1000 m: 22766 |
| unit check: distance 820 with `units=esriSRUnit_Foot` | Total 873, the same as 250 m, so the meter unit is honored |
| EPA point lookup at the same point | `{"PWSID":"PA5020038","PWS_Name":"PITTSBURGH WATER \u0026 SEWER AUTH","Population_Served_Count":520000,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `FinalReportedMaterialPrivate`:
`https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=FinalReportedMaterialPrivate&returnGeometry=false&f=json`

Note: there is no single whole-line class. A whole-line class would have to be built from the two sides. The project has no sourced rule for that yet.

---

## 3. Detroit Water and Sewerage Department (DWSD), Michigan

- Publisher: Detroit Water and Sewerage Department. ArcGIS owner `dwsdadmin_detroitmi`.
- Map page: Web Experience "DWSD Service Line Materials Inventory - Public Viewer", `https://experience.arcgis.com/experience/bad3aa3323f94e4daa11f2a7f9ebfe4c` (item modified 2026-04-20). Web map "DWSD Service Line Material - Public Viewer", item `16cfc40871bc4d4684b7bf58085c9c10`.
- Layer: `https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0` ("Distribution System Service Line"). Item `785ae3fe403c46e48434c9f3108f9c10` "Water Service Lines (Public)", public. This is an ArcGIS Online proxy to the department's server. Polyline layer. OID `OBJECTID`. maxRecordCount 2000. Statistics and distance supported.
- Material fields: `FEDERALCLASSIFICATION` (coded: Lead, Galvanized, Lead Status Unknown, Non-Lead), `PUBLICMATERIAL`, `PRIVATEMATERIAL` (coded, for example PB=Lead, GI=Galvanized Iron, COP=Copper, UNK=Unknown), `EVERLEAD`.
- Last edit: the proxied layer metadata has no `editingInfo`. The service item was modified 2026-03-11.
- Licence or terms: item licence text "This service is made publicly available for reference purposes." The web map and app say "This data is intended for reference purposes only."
- CORS: echo.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":253960}` |
| group by `FEDERALCLASSIFICATION` | Lead Status Unknown 203281; Non-Lead 31961; Lead 16937; Galvanized 1773; (blank) 8. Sum 253960 |
| group by `PUBLICMATERIAL` | (blank) 202177; COP 33958; PB 13024; UNK 3549; DI 964; GI 137; Copper 65; CI 48; CP 15; STL 9; HDPE 3; BS 2; AC 2; PVC 2; NA 2; EP 1; SC 1; PU 1 |
| group by `PRIVATEMATERIAL` | (blank) 202577; COP 33122; PB 13185; UNK 3792; DI 901; GI 205; Copper 64; CI 52; CP 16; NA 15; STL 9; HDPE 8; BS 7; AC 2; PVC 2; PE 1; EP 1; SC 1 |
| distance 250 m at the Coleman A. Young Municipal Center point, group by `FEDERALCLASSIFICATION` | Lead Status Unknown 47; Non-Lead 2. Total 49 |
| EPA point lookup at the same point | No feature returned (the point is outside every boundary polygon) |
| EPA by name: `...Water_System_Boundaries/FeatureServer/0/query?where=PWS_Name%20LIKE%20'%25DETROIT%25'&outFields=PWSID,PWS_Name,Population_Served_Count,Symbology_Field&returnGeometry=false&f=json` | Among 6 results: `{"PWSID":"MI0001800","PWS_Name":"DETROIT CITY OF","Population_Served_Count":633218,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `FEDERALCLASSIFICATION`:
`https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=FEDERALCLASSIFICATION&returnGeometry=false&f=json`

Note: `FEDERALCLASSIFICATION` uses the federal categories directly, so it maps to the project's lead, galvanized, unknown and non-lead without a guess.

---

## 4. San Antonio Water System (SAWS), Texas

- Publisher: San Antonio Water System. ArcGIS owner: an account of the system's GIS team (the account name holds a person's name and is left out).
- Map page: Web Experience "Water Service Line Inventory Map", `https://experience.arcgis.com/experience/1204c39bf0234d54ad74e4a2ae4c4269/` (modified 2024-10-08). Web maps `4a62696797b44c19aff37ee600201892` and `0eaf71451dc348f39bab5d73dc021526` use the layer below.
- Layer: `https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0` ("LCRR Public Inventory"). Item `ab122966be944210a6a06f8161ffb49c`, public, modified 2024-10-04. Proxy to the SAWS server. Point layer. OID `OBJECTID`. maxRecordCount 2000. Statistics and distance supported.
- Material fields: `sys_mat` (Utility Material), `cus_mat` (Customer Material). The layer has only five fields: OBJECTID, FullAddress, sys_mat, cus_mat, GlobalID.
- Last update: no `editingInfo` on the proxied layer. The same web maps include table `https://services.arcgis.com/g7IVOf0Gf9OkqkzV/arcgis/rest/services/InventoryUpdated_view/FeatureServer/0` ("LastUpdated", fields `Updated` and `Lang`, no address data). Query `...?where=1%3D1&outFields=Updated,Lang&returnGeometry=false&f=json` returned `Updated` "June 2026" (English) and "Junio 2026" (Spanish). That table's `lastEditDate` is 2026-06-05.
- Licence or terms: none shown.
- CORS: echo on the layer; `*` on the LastUpdated table.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":660167}` |
| group by `sys_mat` | Non-Lead 532878; Unknown 127289. Sum 660167 |
| group by `cus_mat` | Unknown 359420; Non-Lead 300659; Galvanized 88. Sum 660167 |
| distance 250 m at the San Antonio City Hall point, group by `cus_mat` | Unknown 172; Non-Lead 31. Total 203 |
| EPA point lookup at the same point | `{"PWSID":"TX0150018","PWS_Name":"SAN ANTONIO WATER SYSTEM","Population_Served_Count":1999472,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `cus_mat`:
`https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=cus_mat&returnGeometry=false&f=json`

Note: neither field holds the value "Lead". The inventory lists no lead lines, only unknown, galvanized and non-lead.

---

## 5. Dallas Water Utilities, Texas

- Publisher: City of Dallas, Dallas Water Utilities. ArcGIS owner: an account of the system's GIS team (the account name holds a person's name and is left out).
- Map page: `https://dallascityhall.com/departments/waterutilities/Pages/Lead-and-Copper-.aspx` links to `https://experience.arcgis.com/experience/76bb8bfc0f1c479c927aa8dceadf77c5`. That app uses web map `35327e61ec504ce2941323cfcd9c7cc3`, which uses the layer below.
- Layer: `https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0` ("ServiceLine"). Item `819b5d17561f4f27a5a97064a9bfd3db` "Lead Service Line (view only)", public. Point layer. OID `OBJECTID`. maxRecordCount 2000. Statistics and distance supported.
- Material fields: `bothsidesstatus` (Entire Service Line Status: Unknown, Lead, Non-Lead, Galvanized Requiring Replacement), `utilstatus` and `custstatus` (coded 0=Unknown, 1=Lead, 2=Non-Lead, 3=Galvanized Requiring Replacement), `utilmaterial`, `custmaterial`.
- Last edit: `editingInfo.lastEditDate` 2026-12-02 (22:07 UTC).
- Licence or terms: the item licence text says the data is for informational purposes, is not a survey, and is provided "AS IS" without warranties.
- CORS: `*`.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":325950}` |
| group by `bothsidesstatus` | Unknown 252313; Non-Lead 73614; Galvanized Requiring Replacement 23. Sum 325950 |
| group by `utilstatus` | 2 (Non-Lead) 231888; 0 (Unknown) 94062. Sum 325950 |
| group by `custstatus` | 0 (Unknown) 232366; 2 (Non-Lead) 93561; 3 (Galvanized Requiring Replacement) 23. Sum 325950 |
| distance 250 m at the Dallas City Hall point, group by `bothsidesstatus` | Unknown 451; Non-Lead 235. Total 686 |
| EPA point lookup at the same point | `{"PWSID":"TX0570004","PWS_Name":"DALLAS WATER UTILITY","Population_Served_Count":1356479,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `bothsidesstatus`:
`https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=bothsidesstatus&returnGeometry=false&f=json`

Note: the layer also holds `accountid`. Only count queries are acceptable.

---

## 6. Denver Water, Colorado

- Publisher: Denver Water (Denver Water Board). ArcGIS owner: an account of the system's GIS team (the account name holds a person's name and is left out).
- Map page: Web Experience "Lead Service Line Inventory - LCRR", item `26531bf694514f75806ab04f2d236647` (modified 2026-09-30). It uses web map `c7ab3db61bb7470580d0447967248424` ("LRP Inventory Map - LCRR version"), which uses the layer below. Web map `962ae7d62e8d434992b3b87383c0e57e` ("Lead Service Line Inventory DB Map") uses it too.
- Layer: `https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0`. The service name contains "DEMO", but the layer is named "LSLI_20261109". The service description says it is the LRP inventory with the category changes made for the LCRR in August 2024. Point layer. OID `OBJECTID`. maxRecordCount 2000. Statistics and distance supported.
- Material field: `lsli_final_lead_cat` (alias "Category"). `Category_Desc` holds the HTML text shown in the map popup.
- Last edit: `editingInfo.lastEditDate` 2026-11-10 (22:09 UTC).
- Licence or terms: none shown on the service.
- CORS: `*`.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":311470}` |
| group by `lsli_final_lead_cat` | "No lead service line. Not included in Lead Reduction Program." 279976; "Unknown; unlikely to have lead service line. Not included in the Lead Reduction Program." 12682; "Confirmed lead service line; included in the Lead Reduction Program." 9939; "Unknown; likely to have lead service line. Included in the Lead Reduction Program." 8873. Sum 311470 |
| group by `Category_Desc` | The same four groups with the same counts. The text for the confirmed group says the line contains lead, or is galvanized steel that is or ever was downstream of a lead line, or is downstream of an unknown line |
| group by `d_distributor` | Mostly blank (302357 and 7509 in two blank groups); named distributors from Wheat Ridge 652 down to 3 |
| distance 250 m at the Denver City and County Building point, group by `lsli_final_lead_cat` | No lead 450; Unknown likely lead 88; Unknown unlikely lead 4; Confirmed lead 11. Total 553 |
| EPA point lookup at the same point | `{"PWSID":"CO0116001","PWS_Name":"DENVER WATER BOARD","Population_Served_Count":1287000,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `lsli_final_lead_cat`:
`https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=lsli_final_lead_cat&returnGeometry=false&f=json`

Notes: the confirmed lead class also contains galvanized lines that need replacement, so galvanized cannot be counted apart. The unknown class is split into "likely" and "unlikely" lead. The service name "DEMO" may change without notice.

---

## 7. Philadelphia Water Department (PWD), Pennsylvania

- Publisher: Philadelphia Water Department. ArcGIS owner `pwdgissupport_arcadis` (a support account run by a contractor for PWD).
- Map page: `https://water.phila.gov/service-line/` embeds `https://experience.arcgis.com/experience/63c3a7e613b14b64b9518c9fe624f1e6`. That app uses web map `857a3b24cf344a93994b9032036757a0` ("PWD_PFI_New"), which uses the layer below.
- Layer: `https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0` ("PFI"). Item `453e37658cd94e43ad34e12c76f176d5`, public, modified 2026-11-04. Point layer. OID `OBJECTID`. maxRecordCount 2000. Statistics and distance supported.
- Material fields: `SLClass` (whole line), `MainToCurb_Material`, `CurbToMeter_Material`.
- Last edit: `editingInfo.lastEditDate` 2026-11-28 (04:44 UTC).
- Licence or terms: none shown on the service or item.
- CORS: `*`.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":530791}` |
| group by `SLClass` | Non-Lead 280490; Unknown 226092; Lead 22500; Galvanized 1709. Sum 530791 |
| group by `MainToCurb_Material` | Non-Lead 297309; No Record 226047; Lead 7397; Galvanized 38 |
| group by `CurbToMeter_Material` | Non-Lead 498132; Lead 15577; No Record 15375; Galvanized 1707 |
| distance 250 m at the Philadelphia City Hall point, group by `SLClass` | Non-Lead 1981; Unknown 615; Lead 40; Galvanized 8. Total 2644 |
| EPA point lookup at the same point | `{"PWSID":"PA1510001","PWS_Name":"PHILADELPHIA WATER DEPARTMENT","Population_Served_Count":1600000,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `SLClass`:
`https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=SLClass&returnGeometry=false&f=json`

Note: the same owner also publishes `https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/vwPublicFacingInventory/FeatureServer` (item `8de49f863c07432aa6aaa70d3ce03f1f`, modified 2026-08-04). It was not checked. The public map uses `PWD_PFI`.

---

## 8. Newark Water Department, New Jersey (weaker source)

- Publisher: the layer is owned by `AngellJA_CDMSmith`, a CDM Smith account, not a Newark city account. No link from a Newark city page to it was found in this run. Treat the publisher as unconfirmed.
- Layer: `https://services1.arcgis.com/VVapzOPgBae5joyC/arcgis/rest/services/Newark_WaterAccounts_Website_View/FeatureServer/0` ("WaterAccounts_MasterInventory"). Point layer. OID `OBJECTID`. maxRecordCount 10000. Statistics and distance supported.
- Material fields: `Pipe_Material` (coded: L=Lead, C=Copper, G=Galvanized, U=Unknown, X=No Info/Not Listed, NL=Non-lead, and others), `Replacement_Extent` (replacement program status).
- Last edit: `editingInfo.lastEditDate` 2026-12-03 (02:28 UTC).
- Licence or terms: none shown.
- CORS: `*`.

| Request | Result |
|---|---|
| `.../FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json` | `{"count":38584}` |
| group by `Pipe_Material` | C 35157; U 3078; NL 184; X 95; D 40; Copper 17; (blank) 7; PEX 3; H 2; G 1. No L (lead) group. Sum 38584 |
| group by `Replacement_Extent` | COMPLETED REPLACEMENT 23190; NO LEAD - NEW HOME 6137; (blank) 5113; NO LEAD - VERIFIED 4143; one row with a malformed value. Sum 38584 |
| distance 250 m at the Newark City Hall point, group by `Replacement_Extent` | (blank) 389; COMPLETED REPLACEMENT 385; NO LEAD - NEW HOME 263; NO LEAD - VERIFIED 92. Total 1129 |
| EPA point lookup at the same point | `{"PWSID":"NJ0714001","PWS_Name":"NEWARK WATER DEPARTMENT","Population_Served_Count":294274,"Symbology_Field":"System Sourced"}` |

Full group-by URL used for `Pipe_Material`:
`https://services1.arcgis.com/VVapzOPgBae5joyC/arcgis/rest/services/Newark_WaterAccounts_Website_View/FeatureServer/0/query?where=1%3D1&outStatistics=%5B%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22OBJECTID%22%2C%22outStatisticFieldName%22%3A%22n%22%7D%5D&groupByFieldsForStatistics=Pipe_Material&returnGeometry=false&f=json`

Notes: this is a replacement program table keyed by water account (it holds `Account`). It is not a federal-category inventory. Do not use it until a Newark city page is found that names it.

---

## New York State inventory (already used by the project)

- Publisher: New York State Department of Health. Dataset `https://health.data.ny.gov/resource/j63k-4n92.json`.
- Metadata: `https://health.data.ny.gov/api/views/j63k-4n92.json` returned name "New York State Lead Service Line Inventory", `rowsUpdatedAt` 2026-10-06, licence "See Terms of Use", attribution "New York State Department of Health".
- CORS: `*`.

| Request | Result |
|---|---|
| `https://health.data.ny.gov/resource/j63k-4n92.json?$select=count(*)` | `[{"count":"5863097"}]` |
| `...?$select=sl_category,count(*)&$group=sl_category&$order=count(*) DESC&$limit=50` | Non-Lead 3382706; (blank) 889385; Unknown 882855; Lead 418099; Unknown - Lead Status Unknown 237857; GSLRR 48066; Err:508 3163; then 20 small spellings from 240 down to 1, including one spreadsheet error value (the text #REF followed by an exclamation mark) with 1 row. 27 groups |
| `...?$select=locality,count(*)&$group=locality&$limit=50000` | 4682 distinct `locality` values (spelling variants of one place count separately) |

Population served for the whole New York inventory was not computed.

---

## Candidates that failed or were not usable

| Candidate | What was tried | How it failed |
|---|---|---|
| Chicago Department of Water Management | `https://sli.chicagowaterquality.org/` and its `main.js` | The page calls a per-address POST endpoint, `/ServiceMaterialSuggest/api/`, on its own origin, and an address geocoder at `https://ags.ctrwater.net/hawks/rest/services/Loc_AddressSearch/GeocodeServer`. No public feature layer was referenced. The page reply had no `Access-Control-Allow-Origin`. The POST endpoint was not called, because it takes an address. The ArcGIS directory `https://ags.ctrwater.net/hawks/rest/services?f=json` is public, but no inventory layer was found without probing folders one by one, which was not done |
| Cleveland Water | ArcGIS item "LeadData" (owner `clevelandGISAGO`), `https://utility.arcgis.com/usrsvcs/servers/1dfa71061e164010a6bf98c177a1a6b9/rest/services/Secured/LeadPublicData/FeatureServer?f=json` | HTTP 200 with error body code 403, "You do not have permissions to access this resource or perform this operation." (GWM_0003) |
| Boston Water and Sewer Commission | `https://services5.arcgis.com/ji3WHeqN0AysEK5g/arcgis/rest/services/Water_Service_Line_Inventory/FeatureServer/1` | Works keyless with CORS `*`, but it holds only 2153 rows (`returnCountOnly`), so it is a small subset, not the system inventory. `PUBLIC_SERVICE_LINE_MATERIAL`: NON-LEAD 2002, LEAD STATUS UNKNOWN 140, LEAD 11. `PRIVATE_SERVICE_LINE_MATERIAL` uses mixed codes (L 1906, G 235, C 6 and others). It also holds `CUSTOMERNUMBER`. Last edit 2025-12-02. Rejected |
| Milwaukee Water Works | `https://city.milwaukee.gov/water/LeadPipes/CheckAddress` | The page answered HTTP 403 to this client. Not pursued further |
| Greater Cincinnati Water Works | Web search found a lead map on `la.mygcww.org` | Not checked in this run, for lack of time |
| Saint Paul Regional Water, Minneapolis, Providence Water, Ohio EPA, Illinois EPA, Michigan EGLE, New Jersey DEP, Wisconsin DNR, Indiana | ArcGIS Online searches by city name found no inventory layer for Saint Paul or Minneapolis | State and other utility portals were not checked in this run |
| DC Water layer 0 "Premise Material Status - LPRAP" | Seen in the service list | Not counted. Layer 1 is the one in the public web map |
| Third-party layers ("CT Water Service Line Inventory", "Minnesota Service Lines", "Lead Service Lines_WFL1") | Seen in ArcGIS Online search results | Not opened. They are not published by a water system |

---

## Summary

Counts are whole-line classes where the layer has one. Pittsburgh and San Antonio have no whole-line class, so both sides are given as public / private (Pittsburgh) or utility / customer (San Antonio). "Abandoned" rows in Pittsburgh are not included in the four columns.

| System | State | PWSID | Population served (source) | Layer URL | Material field | Total lines | Lead | Galvanized | Unknown | Non-lead | CORS | Distance query | Last update |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Philadelphia Water Department | PA | PA1510001 | 1600000 (EPA boundaries, point) | https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0 | SLClass | 530791 | 22500 | 1709 | 226092 | 280490 | yes (*) | yes | 2026-11-28 (lastEditDate) |
| San Antonio Water System | TX | TX0150018 | 1999472 (EPA boundaries, point) | https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0 | sys_mat / cus_mat | 660167 | 0 / 0 | 0 / 88 | 127289 / 359420 | 532878 / 300659 | yes (echo) | yes | "June 2026" (LastUpdated table); no editingInfo |
| Dallas Water Utilities | TX | TX0570004 | 1356479 (EPA boundaries, point) | https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0 | bothsidesstatus | 325950 | 0 | 23 | 252313 | 73614 | yes (*) | yes | 2026-12-02 (lastEditDate) |
| Denver Water | CO | CO0116001 | 1287000 (EPA boundaries, point) | https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0 | lsli_final_lead_cat | 311470 | 9939 (includes galvanized) | not separate | 21555 (8873 likely lead, 12682 unlikely lead) | 279976 | yes (*) | yes | 2026-11-10 (lastEditDate) |
| Detroit Water and Sewerage Dept | MI | MI0001800 | 633218 (EPA boundaries, name query) | https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0 | FEDERALCLASSIFICATION | 253960 | 16937 | 1773 | 203281 | 31961 | yes (echo) | yes | no editingInfo; item modified 2026-03-11 |
| DC Water | DC | DC0000002 | 632323 (EPA boundaries, point) | https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1 | Display_Category | 120446 | 5041 (1687 verified, 3354 suspected) | not separate | 8257 (plus 6 blank) | 107142 (61466 verified, 45676 suspected) | yes (echo) | yes | no editingInfo; web map modified 2026-10-02 |
| Pittsburgh Water (PWSA) | PA | PA5020038 | 520000 (EPA boundaries, point) | https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0 | FinalReportedMaterialPublic / FinalReportedMaterialPrivate | 80869 | 4993 / 8864 | 2 / 2788 | 7812 / 3639 | 68027 / 65182 | yes (*) | yes | 2026-10-29 (lastEditDate) |
| Newark Water Department (publisher unconfirmed) | NJ | NJ0714001 | 294274 (EPA boundaries, point) | https://services1.arcgis.com/VVapzOPgBae5joyC/arcgis/rest/services/Newark_WaterAccounts_Website_View/FeatureServer/0 | Pipe_Material | 38584 | 0 | 1 | 3180 (U 3078, X 95, blank 7) | 35401 (C, Copper, D, NL, PEX) | yes (*) | yes | 2026-12-03 (lastEditDate) |
| New York State inventory (reference) | NY | many systems | not computed | https://health.data.ny.gov/resource/j63k-4n92.json | sl_category | 5863097 | 418099 ("Lead" only) | 48066 ("GSLRR" only) | see the New York section | 3382706 ("Non-Lead" only) | yes (*) | no (Socrata, no geometry used) | 2026-10-06 (rowsUpdatedAt) |

Newark's "non-lead" and "unknown" sums group raw codes by their coded-value names. They are this research's grouping, not a class the source publishes. The 2 hydrant (H) rows are left out of the four columns.

## Sources for page links

- [DC Water Service Line Materials Dashboard](https://www.dcwater.com/resources/open-data-portal/service-line-materials-dashboard)
- [Pittsburgh Water, Community Lead Response](https://www.pgh2o.com/your-water/community-lead-response)
- [Dallas Water Utilities, Lead and Copper](https://dallascityhall.com/departments/waterutilities/Pages/Lead-and-Copper-.aspx)
- [Philadelphia Water Department, Service Line Material Map](https://water.phila.gov/service-line/)
- [Chicago Service Line Lookup](https://sli.chicagowaterquality.org/)
