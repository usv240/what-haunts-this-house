# The headline number

Computed once on Dec 3, 2026 by `node scripts/headline.ts --record` (spec 04 requirement 1).

- Dataset: New York State Lead Service Line Inventory, Socrata `j63k-4n92`, https://health.data.ny.gov/d/j63k-4n92
- Dataset `rowsUpdatedAt`: 2026-10-06.
- Query: `https://health.data.ny.gov/resource/j63k-4n92.json?$select=sl_category,count(*) as n&$group=sl_category&$limit=5000`
- The reply has 27 groups and no address. It is kept as `fixtures/nylsl/grouped-categories.json`.
- Each group's `sl_category` went through spec 01's `normalizeCategory`. A blank category, a spreadsheet error and any unrecognized spelling count as unknown (01:7.4).

| Normalized category | Service lines |
|---|---|
| lead | 418,101 |
| galvanized requiring replacement | 48,066 |
| unknown | 2,013,360 |
| non-lead | 3,383,527 |
| no service | 43 |
| total | 5,863,097 |

Headline: 2,479,527 of the 5,863,097 service lines in the inventory are lead (418,101), galvanized requiring replacement (48,066), or not yet identified (2,013,360).

The unknown count includes the rows with a blank category. The brief's Nov 15 counts from the raw file (418,099 lead) differ by 2 rows from this grouped count of the same dataset version.

## People served by the covered systems and in New York (spec 06 task 2.3)

Read on Dec 3, 2026 from EPA's community water system service area boundaries, the same layer as source 6: https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0. No key. The calls and replies are in `docs/sources/verified.md` Part 7.

- The call for one system, with `<PWSID>`:

```
https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query?where=PWSID%3D'<PWSID>'&outStatistics=%5B%7B%22statisticType%22%3A%22sum%22%2C%22onStatisticField%22%3A%22Population_Served_Count%22%2C%22outStatisticFieldName%22%3A%22pop%22%7D%2C%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22PWSID%22%2C%22outStatisticFieldName%22%3A%22systems%22%7D%5D&returnGeometry=false&f=json
```

| PWSID | System | Population served (`pop`) |
|---|---|---|
| PA1510001 | Philadelphia Water Department | 1,600,000 |
| TX0150018 | San Antonio Water System | 1,999,472 |
| TX0570004 | Dallas Water Utilities | 1,356,479 |
| CO0116001 | Denver Water | 1,287,000 |
| MI0001800 | Detroit Water and Sewerage Department | 633,218 |
| DC0000002 | DC Water | 632,323 |
| PA5020038 | Pittsburgh Water | 520,000 |
| | total | 8,028,492 |

- The same layer with `where=PWSID IN ('PA1510001','TX0150018','TX0570004','CO0116001','MI0001800','DC0000002','PA5020038')` and the same `outStatistics` returned `{"pop":8028492,"systems":7}`.
- New York, with `where=PWSID LIKE 'NY%'`:

```
https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query?where=PWSID%20LIKE%20'NY%25'&outStatistics=%5B%7B%22statisticType%22%3A%22sum%22%2C%22onStatisticField%22%3A%22Population_Served_Count%22%2C%22outStatisticFieldName%22%3A%22pop%22%7D%2C%7B%22statisticType%22%3A%22count%22%2C%22onStatisticField%22%3A%22PWSID%22%2C%22outStatisticFieldName%22%3A%22systems%22%7D%5D&returnGeometry=false&f=json
```

- Reply: HTTP 200, `{"pop":18094875,"systems":1791}`. So 1,791 New York community water systems list 18,094,875 people served in all.
- This is a sum of each system's own `Population_Served_Count`. A person served by two systems counts twice, so it is not a count of New York residents.

The page line, `POPULATION_LINE` in `packages/web/src/explain.ts`, on the first screen: "The seven water systems whose service line counts this page reads serve 8,028,492 people, and New York's 1,791 community water systems list 18,094,875 people served, per EPA's community water system service area boundaries, read Dec 3, 2026. A person served by two systems counts twice in the New York sum." It links to the layer. The 8,028,492 is computed in `packages/records/src/sources/lsl-nearby.ts` from the seven counts above.