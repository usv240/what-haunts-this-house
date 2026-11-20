---
inclusion: always
---

# Testing

## Tools

- Vitest for every test.
- fast-check for property tests.
- Run once with `npm test`, which is `vitest --run`. Never start watch mode.
- Type check with `npm run typecheck`.

## Test first

- For each spec task, write the failing test before the code.
- Run it and see it fail for the right reason. Then write the code that makes it pass.
- A task is done when its tests pass, `npm run typecheck` passes, and no other test broke.

## Ids

- Acceptance criteria in a spec's requirements.md have ids `<spec>:<req>.<n>`. For example, `01:2.3` is spec 01, requirement 2, criterion 3.
- Correctness properties in a spec's design.md have ids `P<spec>.<n>`, for example `P01.4`. The spec number always has two digits.
- Each test name starts with the id it covers:
  - a property test: `it('P01.4: normalizer never maps an unrecognized category to non-lead', ...)`;
  - an example test: `it('01:2.3 shows a timeout message for the flood map', ...)`.
- The Vitest evidence reporter, scripts/vitest-evidence-reporter.ts, logs every failed test whose name holds a `P<spec>.<n>` id to .kiro/EVIDENCE.md, marked `via: reporter`. Keep the id in the test name so failures are recorded.
- Honesty rules have ids H1 to H9 (see honesty.md). Name them in the criterion or test that covers them.

## Fixtures

- Tests read recorded responses from `fixtures/<source>/<case>.json`. Record them once from the real API and commit them.
- Fixtures may hold only the test address, 1300 Perdido St, New Orleans, LA 70112, and the placeholder street EXAMPLE. For New York lead rows, replace the house number and street with 16 EXAMPLE AVE (or the street alone with EXAMPLE AVE for a street-level row), keep the other fields, and replace the row's coordinates. Do this in memory, before the file is written: no real New York address or coordinates may ever reach the disk. Pick rows by `sl_category` and `locality`, never by an address.
- Tests use "16 Example Ave" for any New York address. Never a real one.
- The fixture-check hook runs on save. `npm test` also checks every fixture.

## No network, no Bedrock

- Tests never call the network or Bedrock.
- tests/setup/no-network.ts replaces `fetch` with a function that throws.
- Code that calls a source or the model takes its client as a parameter, so tests can pass a fake that reads fixtures.

## Evidence log

- .kiro/EVIDENCE.md is append-only and hash-chained.
- Only scripts/evidence.ts writes it, through the PostTaskExec hook and the Vitest reporter.
- Never edit, move or delete it. The guard hook blocks direct writes.
- Check it with `npm run evidence:verify`.
