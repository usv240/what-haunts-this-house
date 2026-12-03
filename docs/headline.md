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
