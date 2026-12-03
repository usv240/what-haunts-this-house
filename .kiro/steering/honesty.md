---
inclusion: always
---

# Honesty rules

These rules come from the "Honesty rules" section of docs/brief.md. Each rule is written so that a test can check it. Cite the rule id (H1, H2 and so on) in the test name or in the spec criterion that covers it.

"User-facing text" means every string the app shows or prints. That covers ghost names, ghost lines, quiet rooms, source panels, error messages, the water system request and the seller or landlord letter. "Model text" means any part of that text written by the model on Bedrock.

## H1. Scope words: tract, county, point

- Text built from a National Risk Index record says "this tract" or "this census tract".
- Text built from a disaster declaration record or a radon zone record uses the scope word from the last word of the Census county name: "this county", "this parish", "this borough", "this city", or "this area" for any other ending.
- Text built from NFIP claims says "in this ZIP code".
- Text built from the water system boundary follows H9.
- No user-facing text contains "your house", "your home", "your building", "this house", "this home" or "this building", with two exceptions:
  - text built from the flood zone record, which is read at the address point;
  - text built from an address-level service line record.
- Check: for every ghost, quiet room and letter fact whose source is not the flood zone or the service line, the text matches none of the phrases above, case-insensitive.

## H2. Unknown service lines are not yet identified

- When the normalized category of a service line is unknown, the text says the water system "has not yet identified" the line's material.
- That text never calls the line "lead", "safe", "non-lead" or "lead-free".
- Check: for every unknown-category record, the ghost line contains "not yet identified" and contains none of the words "safe", "lead-free" or "non-lead". It does not say the line is lead.

## H3. Street-level matches say so

- An inventory row with no house number, or a match made on the street name without the house number, is a street-level match.
- A street-level match is never presented as the address's own line.
- Its text says the record is for the street, for example "a service line on this street", and the source panel shows the row's street_address as recorded.
- Check: for every street-level match, the text contains "this street" and does not contain "your" or the visitor's house number.

## H4. Never "safe"

- No user-facing text contains the words "safe", "safely", "safety", "risk-free" or "no risk", case-insensitive, in any state.
- A house with no ghosts reads "No high ratings on these records." and is followed by the list of every source checked, with its result.
- Check: scan all user-facing text, including model text, templates and the letter, for the banned words. The quiet-house text equals the line above, and the checked list names every source that was read.

## H5. Numbers and dates in model text come from the records

- Every number and every date in model text must appear in the records returned for that address. This covers integers, decimals, percentages, years, month and year pairs, and full dates.
- Before comparing, normalize both sides: strip thousands separators, and reduce dates to ISO form (YYYY, YYYY-MM or YYYY-MM-DD).
- If any number or date in a piece of model text is not found in its records, the whole piece is replaced by the plain template line for that ghost or letter section. The model text is never shown in part.
- Check: this is a property test. For any records and any model output, the shown text either passes the check or equals the template line.

## H6. Every ghost links to its source

- Every ghost and every quiet room has a source link to the public record or dataset it came from.
- It also shows the dataset version or update date where the source gives one, for example NRI_VER "December 2025".
- Check: no ghost or quiet room renders without a non-empty https source URL.

## H7. Flood insurance statement

- When the point is in a special flood hazard area (SFHA_TF is "T"), the page states that a federally backed mortgage there requires flood insurance.
- When SFHA_TF is not "T", the page does not make that statement.
- Check: the statement appears if and only if SFHA_TF is "T".

## H8. No personal data kept

- No accounts.
- The address and its records live only in the 24-hour response cache.
- Logs, analytics, error reports and the evidence log hold no address, no ZIP code and no coordinates. A log line may hold only the source name, the result kind, the HTTP status, the duration, the tract and the county FIPS. See data.md.
- The rate limit keys clients by a salted SHA-256 hash of the IP, kept in memory only for its window, and never logged.
- Check: run a test request and scan the captured log output for any part of the address, the ZIP code, the coordinates and the client IP.

## H9. The water system is the one that likely serves the address

- EPA's service area boundaries are estimates. Text built from them says "the water system that likely serves this address", or "the water systems that likely serve this address" when there is more than one.
- The text never drops "likely" and never says a system does serve the address.
- Check: every line built from the water system boundary contains "likely serve" and none of "serves this address" without "likely" before it.

## H10. Nearby counts are for the area, not the address's line

- Text built from a nearby count (source 9) says "within 250 meters of this address".
- It never says "this street", never names a home, and never says the address's own line is lead or not.
- A nearby count is never a ghost. It is a record in the basement card and a letter fact.
- Class labels are the system's own record values, shown inside quotation marks. The H1 and H4 checks apply to the page's own wording around them.
- When fewer than 10 service lines are listed within 250 meters, the text is "Fewer than 10 service lines are listed within 250 meters of this address." and no class count is shown.
- Check: for any nearby counts, the text contains "within 250 meters of this address", none of the H1 phrases and not "this street"; a total under 10 shows no class count (P06.2).
