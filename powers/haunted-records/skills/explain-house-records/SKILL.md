---
name: explain-house-records
description: Explain the public records that haunt a US address (flood zone, National Risk Index hazards, radon zone, disaster declarations, NFIP claims, New York lead service lines) with the count-only haunted-records tools. Use when someone asks what haunts an address, what records exist for a home they may buy or rent, or what a ghost from What Haunts This House means.
---

# Explain the records for an address

## Step 1: Read the rules

Read `records-without-the-home.md` and `ghost-lines.md` from this power's steering. They say which scope word each record takes and which values never leave the tool.

## Step 2: Ask the records tool

Call `records_for_address` with the address as the person wrote it. Do not repeat the address back with a ZIP code and a date, and do not ask the tool for a tract id, coordinates or a `Locid`: it refuses.

If the tool answers with an error, say what failed in one plain sentence and stop.

## Step 3: Explain each ghost

For each ghost in the answer, call `explain_ghost` with its name. Write one short paragraph per ghost:

1. The ghost name.
2. One plain sentence: the record, the rating (the tool gives it for each National Risk Index ghost) and the scope word from the tool ("this census tract", "the address point", "this parish").
3. The rating rule that made it a ghost.
4. The source link.

Then say how many quiet rooms were checked, and list each source with its result.

## Step 4: Claims and declarations

Give the number of disaster declarations with the scope word the tool gives in `declarationsScope`. If the person gives a ZIP code, call `claims_count` and give the count and the number of years with a claim, "in this ZIP code". Say that it describes the ZIP code, not any one building.

## Step 5: The flood insurance statement

If `floodInsuranceStatement` is true, say that a federally backed mortgage at that point requires flood insurance. If it is false, do not say it.

## Step 6: Questions to ask

End with three to five polite questions the reader can put to the seller or landlord, built only from the ghosts that appeared: past flood damage, insurance claims and repairs, a radon test, the service line material and its replacement schedule. Ask; do not accuse.

## Never

- Never call a place safe, or say it has no risk.
- Never put a street address with a ZIP code and a date, a tract id or coordinates in the answer.
- Never claim more about a building than its flood zone and, in New York, its service line.
