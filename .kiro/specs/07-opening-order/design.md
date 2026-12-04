# Spec 07: Design

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-04 | Kiro | First version. |

## 1. The page

- `packages/web/src/opening.ts` holds `PERSONAL_LINE`, `PERSONAL_CITE`, `PERSONAL_LINK`, `FIELD_LINE`, `FIELD_LINK` and `FIELD_CITE`.
- `App.tsx` renders `p.personal` as the opening's first child, and the field line as the first line of `.reach`.
- `globals.css` adds a `me` grid area on every width. Under 600 px, `.why` is `display: contents`, so `.harm` keeps the `why` area and `.reach` takes a `reach` area after `act`.
- No new correctness property: the order is checked by example tests 07:1.1 to 07:1.3 and by the visual check (06:4.4).

## 2. The documents

- README: the new top block, the three sections, neutral wording.
- `scripts/field-study.ts` writes the "Scope and what each measure teaches" heading and the held-out line; `docs/field-study.md` gets the same section with no rerun, so its counts are unchanged.
- `docs/kiro-feedback.md` is built from the run records in `docs/agent-runs/` and the spec 05 notes.
