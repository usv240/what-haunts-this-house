# Spec 04: The headline number and deployment. Design

Spec 04 has no design beyond its tasks, which are each a file or one command (tasks.md). This file holds only the correctness properties, so that their ids are declared where testing.md says.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-04 | Kiro | First version, with P04.1 for requirement 8. |
| 0.2 | 2026-12-04 | Kiro | Correction: rev 0.1 above, dated 2026-12-04, was written on 2026-12-03 at 10:57 EST, per git log. The commit is 4bb44dc. Rev 0.1 is left as it was written. |

## Correctness properties

| Id | Property | Covers |
|---|---|---|
| P04.1 | For any text the function sends for a finding, the line the static page shows either passes the model check of 03:4.3 or equals the template line, and a template line carries no model mark. | 04:8.4, 04:8.5, H5 |

The test is in `packages/web/test/words-client.test.tsx`.
