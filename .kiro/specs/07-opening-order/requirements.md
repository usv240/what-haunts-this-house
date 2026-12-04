# Spec 07: The opening order and the round 3 judge fixes. Requirements

Approved in advance by the owner's round 3 instruction of Dec 4, 2026 (the opening order, the README sections, neutral wording). Inside spec 06's approval conditions: no new source, no new key, light stays the default theme, honesty rules H1 to H10 unchanged.

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-04 | Kiro | First version. |

## Requirement 1: the opening order on the page

1. WHEN the first screen renders THEN the first element of the opening SHALL be the personal statement, word for word from line 3 of the What Haunts This House section of submission/personal-lines.md, with its cited source (the New York State Lead Service Line Inventory, 2,013,360 lines not yet identified, counted Dec 3, 2026). Line 1, the recommended line, quotes "no known safe level", and honesty rule H4 bans "safe" on the page.
2. The opening SHALL then show, in source order: the display number "4 million" with its EPA citation, the CDC line, this project's field study result with its link, the movers share and the replacement cost, then the address form.
3. The field study line SHALL match docs/field-study.md (48 of 50 houses drawn, median 2.0 s).
4. On a phone (under 600 px) the reach lines MAY follow the form, so the address field still shows at 390 by 844 (06:4.4). Their source order stays before the form.

## Requirement 2: the README and the field study

1. The README SHALL open with the personal statement, then the EPA number as a heading with its citation, then the field study result, then who it can help (Census and EPA figures), then the live link.
2. The README SHALL have the sections "What runs live today, what is a labelled example, what comes next", "Safety, law and privacy" and "Use this in your own AWS project".
3. The field study report SHALL call itself a held-out evaluation and name its scope under "Scope and what each measure teaches", with the rerun command.
4. docs/kiro-feedback.md SHALL list each Kiro friction point hit in this project with steps, the exact message, the version, a severity and a suggested fix.

## Requirement 3: the basement card while the records arrive

1. WHILE the EPA water system map has not answered THEN the basement card for an address outside New York State SHALL say "The EPA water system map is still answering." and SHALL NOT say it was not read.
2. WHEN the map failed THEN the card SHALL keep its line "The EPA water system map was not read, so no water system is named here."

## Requirement 4: surface fixes

1. Cards and notes SHALL use a 1 px border all round, not a thick coloured left border (design-taste rule on side stripes).
2. Reading paragraphs in the headline section and the footer SHALL be at most 70ch wide.
