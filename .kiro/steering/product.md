---
inclusion: always
---

# Product: What Haunts This House

Source: docs/brief.md, written with Claude Code on Nov 14, 2026, before any Kiro work. The write-up says so.

## One line

Type any US address and meet what haunts it. The lead in the water pipe, the flood zone, the natural hazards and the radon zone on public record for that place appear as ghosts in a drawn house, each with its source. The county's past disasters are shown with what was checked. The app then writes the questions to put to the seller or landlord before you sign.

Category: Kiroween 2026 Costume Contest. The ghosts are the data. Each ghost is a real federal or state record. The house is empty when the records are quiet.

## Who it is for

Someone about to buy or rent a home. The judge is the first user: they type their own address and get an answer in under ten seconds.

## The loop

1. Address in. One text field for a US street address.
2. Place. The Census geocoder returns coordinates, state, county and census tract.
3. Records. Read the flood zone at the point, the risk index for the tract, the disaster declarations and the radon zone for the county, the water system that likely serves the point, the NFIP claims count for the ZIP code and, in New York, the lead service line inventory for the address.
4. Ghosts. In this order:
   - The water service line, first and most serious. It appears when the inventory lists the line as lead, as galvanized requiring replacement, or as unknown. It shows the material and the installation date the water system recorded.
   - One ghost per hazard rated "Relatively High" or "Very High" for the tract.
   - One ghost for the flood zone when the point is in a special flood hazard area.
   - One ghost for radon when the county is in EPA radon zone 1, worded as "this county". Zones 2 and 3 are quiet rooms, and their line still says EPA advises testing every home.
   - The county's disaster history is a quiet room, not a ghost: almost every county has a declaration, and there is no sourced threshold. It shows the number of distinct declarations and the date and title of the most recent one, and it is a letter fact.
   - Each ghost has a name, one line written by the model from its record, the record itself, and a link to the source.
   - Hazards rated lower, or "Not Applicable", show as quiet rooms, so the visitor sees what was checked.
5. The deed.
   - For a lead or unknown service line: the name of the water system that likely serves the address (or, if none is found, the locality and a note that the inventory does not name the system), and a request to send it asking for the line's verified material, the replacement schedule and a water test.
   - A letter to the seller or landlord, built from the ghosts that appeared and the letter facts. It asks in writing about past flood damage, insurance claims and repairs, and lists the documents to request. It gives the county's disaster declarations and the NFIP claims count and years for the ZIP code.
   - When the point is in a special flood hazard area, the page says plainly that a federally backed mortgage there requires flood insurance.
   - The letter can be copied or printed.

## The four specs

| Spec | Feature |
|---|---|
| 01-address-to-records | Address to place to the record sets (flood zone, risk index, disasters, New York lead inventory and its category normalizer, likely water system, radon zone, NFIP claims by ZIP), with source links, timeouts, a 24-hour cache, and a clear message for each failure |
| 02-ghost-house | The drawn house, ghosts and quiet rooms, the source panel for each ghost, mobile and reduced-motion versions |
| 03-the-letter | The seller or landlord letter, built from the ghosts, with the number-and-date check on model text |
| 04-headline-and-deploy | The headline number, a live URL, a README a judge can follow |

Work one spec at a time, in order. Do not start a spec before the previous one is accepted.

## Out of scope

- Accounts and saved searches.
- Map tiles.
- Paid data, or any source that needs a key or a login.
- Any claim about a specific building beyond its flood zone and, where the inventory lists it, its service line.
- Any country other than the US.
- Code, data or users shared with the Unghost entry. This repo is TypeScript over hazard records for home buyers and renters.

## Stack

TypeScript. Next.js with server route handlers that call the public APIs. Hosted on AWS Amplify. The same page is also exported as a static site to GitHub Pages, where the browser calls the sources directly and the model step is off (approved by the user on Dec 3, 2026). One model on Amazon Bedrock for the ghost lines and the letter: the smallest Claude model that writes well, with its id looked up, never guessed. Vitest and fast-check. Apache-2.0.
