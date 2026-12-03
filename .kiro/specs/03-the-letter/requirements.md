# Requirements Document

Spec 03: The letter.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, for the Dec 4 shipping scope that the user approved on Dec 3, 2026. |

## Introduction

Spec 03 turns the record bundle into two pieces of text the visitor can send: the request to the water system, when the service line ghost appeared, and the letter to the seller or landlord. Both are built from template sections. On the server version, the model on Amazon Bedrock may rewrite the ghost lines and the letter's opening paragraph; every piece of model text passes the number-and-date check (H5) or is replaced by its template.

## Glossary

| Term | Meaning |
|---|---|
| Letter | The text to the seller or landlord, built from the findings and letter facts. |
| Water system request | The text to the water system that likely serves the address, asking about the service line. |
| Model text | Text written by the model on Bedrock (honesty.md). |
| Template text | Text built from fixed sentences and recorded values. |
| Model check | The check in requirement 4 on every piece of model text. |

## Requirements

### Requirement 1: The letter to the seller or landlord

**User Story:** as a buyer or renter, I want a polite letter with the right questions, so that I can ask in writing before I sign.

#### Acceptance Criteria

1. THE letter SHALL open with "Dear seller or landlord," and a paragraph saying the writer read public records for the address and has questions before signing.
2. FOR each finding, THE letter SHALL state its line as the record says it, and ask the questions for that kind in the table below.

   | Kind | Questions |
   |---|---|
   | Flood zone, or a flooding hazard (IFLD, CFLD, TSUN) | Has the property had flood or water damage? When, and what was repaired? Is there a flood insurance policy, and what does it cost each year? Have flood insurance claims been paid for this property? |
   | Service line | What is the material of the water service line on both sides, as verified by the water system? Has the line been replaced, or is a replacement scheduled? Has the water been tested for lead, and can you share the results? |
   | Radon | Has the property been tested for radon? When, with what result, and is there a mitigation system? |
   | Wind hazards (HRCN, SWND, TRND, HAIL) | How old is the roof? Have there been wind or hail insurance claims or repairs? |
   | Wildfire | Has the property had fire damage or a wildfire insurance claim? |
   | Any other hazard | Has this hazard damaged the property, and what was repaired? |

3. THE letter SHALL give the disaster declaration fact (the distinct count and the most recent declaration) and the NFIP claims fact for the ZIP code, worded with their scope words (H1).
4. THE letter SHALL list the documents to request: the seller's disclosure form, the flood insurance policy and claims history, an elevation certificate where the point is in a special flood hazard area, inspection reports, repair receipts, and, for a service line finding, any water test results.
5. WHEN `floodInsuranceStatement` is true, THE letter SHALL include the flood insurance sentence from spec 02 (H7).
6. THE letter SHALL close with "Thank you." and no signature line holding personal data.
7. THE letter SHALL NOT accuse, SHALL NOT contain an exclamation mark, and SHALL follow copy.md and honesty.md.
8. WHEN the bundle has no finding, THE letter SHALL still ask the flood damage, insurance claims and repairs questions, and SHALL say "No high ratings on these records." (H4).

### Requirement 2: The water system request

**User Story:** as a buyer or renter, I want to ask the water system about the line, so that I learn what the inventory could not tell me.

#### Acceptance Criteria

1. WHEN a service line finding exists, THE page SHALL show a request addressed to the water system or systems that likely serve this address (H9), or, if none is known, to the water system for the inventory's locality, saying the inventory does not name the system (01:8.7).
2. THE request SHALL ask for the line's verified material on both sides, the replacement schedule, and a water test.
3. WHEN no service line finding exists, THE page SHALL NOT show the request.

### Requirement 3: Copy and print

#### Acceptance Criteria

1. THE letter and the request SHALL each have a "Copy" button that puts the plain text on the clipboard and says "Copied." in a live region.
2. THE page SHALL have a "Print the letter" button. The print style SHALL show only the letter and the request, without the house.

### Requirement 4: Model text and the model check (H5)

**User Story:** as a visitor, I want any model-written text to state only what the records say.

#### Acceptance Criteria

1. ON the server version, THE words route SHALL ask the model on Amazon Bedrock, by the Converse API, for one plain sentence per finding and one opening paragraph for the letter, giving it only the item's record and template line.
2. THE model id SHALL come from the environment variable `WHTH_MODEL_ID`, and default to `us.anthropic.claude-haiku-5-5`, the US inference profile for Claude Haiku 5.5, looked up in the Amazon Bedrock model card on Dec 3, 2026.
3. EVERY piece of model text SHALL pass the model check before it is shown: each number and date in it, normalized as honesty.md H5 says, appears in its records; it contains none of the H4 words; it has no building phrase unless its scope is "address" or "point" (H1); a water line keeps "likely serve" (H9); it has no exclamation mark, no Unicode dash other than "-", no emoji and is at most 400 characters.
4. IF a piece of model text fails the model check, THEN THE page SHALL show the template text for that piece, whole. Model text SHALL never be shown in part.
5. IF the words route fails, times out after 8 seconds or is not available, THEN THE page SHALL show the template text, and SHALL say "The ghost lines are written from templates."
6. ON the static version, THE page SHALL use template text only and SHALL say "The ghost lines are written from templates. The model step runs only on the server version."
7. THE words route SHALL take a POST body with the items, SHALL apply the records route's per-client rate limit, and SHALL log no record value.

## Correctness properties

| Id | Property | Criteria |
|---|---|---|
| P03.1 | For any records and any model output, the shown text either passes the model check or equals the template text. | 03:4.3, 03:4.4, H5 |
| P03.2 | For any number or date not in the records, model text holding it is replaced by the template. | 03:4.3, H5 |
| P03.3 | For any bundle, the letter contains a question block for every finding, the disaster fact when there is one, and the flood insurance sentence if and only if the flag is set. | 03:1.2, 03:1.3, 03:1.5, H7 |
| P03.4 | For any bundle, the letter and the request contain none of the H4 words, no exclamation mark and no em or en dash. | 03:1.7, H4 |
| P03.5 | For any bundle, the water system request appears if and only if a service line finding exists, and every line naming a system says "likely serve". | 03:2.1, 03:2.3, H9 |
