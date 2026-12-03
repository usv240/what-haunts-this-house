---
inclusion: auto
name: fixtures
description: How to record, edit or check a test fixture under fixtures/, including New York lead service line rows. Use when asked to record a reply from a source, add a fixture, or change one.
---

# Fixtures

- Record each source once from the real API with `scripts/record-fixtures.ts`, and commit the reply under `fixtures/<source>/<case>.json`.
- A fixture may hold only the test address 1300 Perdido St, New Orleans, LA 70112, and the placeholder street EXAMPLE.
- Pick New York inventory rows by `sl_category` and `locality`, never by an address. Redact in memory before the file is written: the house number and street become 16 EXAMPLE AVE (or EXAMPLE AVE for a street-level row), the ZIP becomes 14202, every recorded date becomes 1950-01-01, a non-blank note becomes "Locid: 00000", and the point becomes the Delaware Park point in `fixtures/README.md`.
- Any other point must be open water or public land, listed in `fixtures/README.md` with why it was chosen. The privacy sweep allows only listed points.
- The PostFileSave hook runs `scripts/check-fixture.ts` on each saved fixture. `npm run check:fixtures` checks them all, and CI runs it.
- Tests read fixtures through a fake HTTP client. No test calls the network.
