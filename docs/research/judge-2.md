# Judge research 2: past winners, the harm, and the best tools

Written Dec 3, 2026. Every page below was fetched on Dec 3, 2026 unless a line says otherwise. Quotes are copied from the fetched text. Where a page could not be fetched, the line says "not verified" and gives no figure.

How the fetching went:

- Devpost returned HTTP 403 for every page tried (project pages, the Kiroween 2025 gallery, the Kiroween 2026 gallery), from both the fetch tool and PowerShell. The Wayback Machine had one archived Devpost page (Upload Drive-In). Winner names and categories for 2025 therefore come from the local notes `C:/Hackathons/Kiroween 2026/past_winners_2025.md` and `past_winners_code_with_kiro_2025.md` (gathered from Devpost on 2026-10-30), checked against GitHub, dev.to and the archive where possible.
- floodsmart.gov and agents.floodsmart.gov did not resolve or returned 403. FEMA facts come from fema.gov pages instead.
- eCFR redirected to a bot check (unblock.federalregister.gov). The inventory deadline is quoted from the Federal Register text of the LCRI and from an EPA compliance advisory instead.
- The Census Data API now asks for a key, so it was not used. Census figures come from census.gov pages and a Census press release PDF.

---

## (a) What made past winners win

The 2026 Costume Contest brief, from the local copy of the rules (`C:/Hackathons/Kiroween 2026/Rules.md`, line 69): "Costume Contest: Build any app but show us a haunting user interface that's polished and unforgettable. Bring in spooky design elements that enhance your app's function."

### Six winners

1. **Seance**, Kiroween 2025, Best Costume Contest (category from local notes; Devpost page https://devpost.com/software/seance returned 403).
   - First screen: a world map. The author's post says: "The experience starts with an interactive world map. Click a country, and you're dropped into one of three thematic paths". https://dev.to/victor_bash_128d907e9ba86/building-seance-my-kiroween-hackathon-experience-3pc
   - What made it stand out: the spooky parts do a job. "Get it wrong, and the book dramatically flips all the way back to the beginning", and there is "a heartbeat that intensifies when you're about to answer." The motion is the game's feedback, which is the Costume brief's "enhance your app's function" line.

2. **InteractionKit**, Kiroween 2025, Overall 1st. The repository title says "Winner of the Kiroween 2025 Grand Prize." https://github.com/Harpita-P/Kiro-InteractionKit (Devpost: https://devpost.com/software/kiro-interactionkit, 403).
   - First screen: the README opens on the kit, then the first featured app, "A fun, hand-controlled pumpkin-slicing game where players solve quick math problems by pinching to slice the correct pumpkins."
   - What made it stand out: Kiro is the product's engine. "Kiro uses the 3 Hooks in .kiro/hooks/ to automatically integrate any new hand, head, or face gestures you request in your spec."

3. **SpookBnB, When Dark Mode Gets Truly Dark**, Kiroween 2025, Overall 3rd (local notes only; https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark returned 403, and no other copy was found).
   - First screen, per the local notes: a polished, normal-looking cabin rental page in light mode. Its tagline: "Toggle dark mode to reveal a flashlight-guided nightmare where you must solve puzzles to escape."
   - What made it stand out: one toggle is the reveal. The calm page and the haunted page are the same page.

4. **Faxi**, Kiroween 2025, Best Resurrection and Influencer Judges' Choice (local notes only; https://devpost.com/software/faxi-16iecy returned 403).
   - First screen, per its tagline in the notes: "Handwrite a request, fax it, and our AI turns it into two-way email, bookings, or online orders."
   - What made it stand out: a real input (a handwritten fax) and a real output that leaves the screen (a fax back). Not re-verified in this run.

5. **Upload Drive-In**, Code with Kiro 2025, 1st place (local notes for the prize; the archived Devpost page was fetched: https://web.archive.org/web/20251113053822/https://devpost.com/software/upload-drive-in).
   - First screen: the first gallery caption is "The file management screen for admin and employee users with file previews and file filtering."
   - What made it stand out: a plain, working tool with a live URL (uploads.morton.dev, listed under "Try it out") and a first paragraph about a person's problem: "I've seen clients struggle with ad-hoc solutions, like emailing large attachments, dealing with clunky FTP servers, or wrangling with permissions in cloud drives."

6. **Zombie Blaster**, Kiroween 2025, Social Blitz Prize (local notes only; https://devpost.com/software/zombie-blaster returned 403).
   - First screen, per the notes: the page "Opens with a 'TL;DR for Judges' evidence table."
   - What made it stand out, per the notes: zapping a zombie "triggers real Sonrai API calls to quarantine unused AWS IAM identities." The game has a real effect. Not re-verified in this run.

### Lessons for What Haunts This House

1. **Make every haunting do a job (Seance).** Seance's book flip and heartbeat are feedback, not decoration. In our house, tie motion to the record: the lead line ghost moves first and most, a "Very High" ghost moves more than a "Relatively High" one, and quiet rooms stay still and lit. Then say so in one line on the page, in the brief's own words: the spooky design enhances the function.
2. **Stage one reveal (SpookBnB).** SpookBnB's whole pitch is one toggle. Our first screen should show the empty drawn house, then let the ghosts arrive one by one in the brief's order (service line, hazards, flood, radon) as each source answers. The gallery's first image should be that moment for the sample address, not a diagram.
3. **Name the Kiro part that does product work (InteractionKit).** InteractionKit's hooks add a gesture end to end. Our equivalent is the honesty gate and the privacy warden. Put one sentence near the top: what a named hook or agent did to a real line of text, with a link to its run log in `docs/agent-runs/`.
4. **End on paper (Faxi).** Faxi's output leaves the screen. Ours is the printed letter to the seller or landlord and the request to the water system. Show the printed letter in the gallery, and make "Print the letter" visible without scrolling far on a phone.
5. **One live URL, one real input, a person in line one (Upload Drive-In).** Its first paragraph is a person with a problem, and the judge can use the tool. Our first line should be the buyer or renter about to sign, and the judge should be able to type their own address and see a house fill in.
6. **Put a judges' table first (Zombie Blaster).** A short "For judges" table above the fold: try the sample, type your own address, open a source panel, print the letter. The README's "Judges: try it" list already does this; keep it first on the Devpost page too.
7. **Show a real effect, not only a report (Zombie Blaster, Faxi).** The letter and the water system request are the effect. The page should say what a buyer can do with them today: send the request to the water system that likely serves the address, and ask the seller the listed questions in writing before signing.

---

## (b) The harm, in official, current, citable facts

All fetched Dec 3, 2026.

### 1. Lead service lines in the US

- **Current EPA estimate: 4 million.** EPA, "Fact Sheet: 2025 Update to the 7th Drinking Water Infrastructure Needs Survey and Assessment (DWINSA)", November 2025. https://www.epa.gov/system/files/documents/2025-11/fact-sheet-2025-7th-dwinsa-update.pdf
  - Quote: "With the latest data from 2025, EPA estimates that there are 4 million lead service lines across the country."
  - Quote: "3 million reported LSLs and 1 million service lines reported as 'unknown' that are predicted to be LSLs."
  - Method note from the same sheet: "if a state did not report any data for a water system's inventory, EPA assumed that all its service connections were non-lead."
- EPA's DWINSA page agrees. EPA, "EPA's 7th Drinking Water Infrastructure Needs Survey and Assessment", last updated May 20, 2026. https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment
  - Quote: "The 7th DWINSA now estimates a total of four million lead service lines."
- **The 2023 figure of about 9.2 million: not verified in this run.** No fetched EPA page states it. The 2025 fact sheet says the 2023 report "included, for the first time, an assessment of needs for replacing lead service lines" from "a lead service line questionnaire sent to a statistical sample of drinking water systems in 2021". The 2025 figure replaces it. Do not show 9.2 million.
- No 8th DWINSA was found.

### 2. The rules: inventory deadline and 10-year replacement

- **Inventory deadline, October 16, 2024.** eCFR (40 CFR 141.84) could not be fetched (bot check). Two official texts state it:
  - Federal Register, "National Primary Drinking Water Regulations for Lead and Copper: Improvements (LCRI)", published Oct 30, 2024, document 2024-23549. https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri (full text read from https://www.federalregister.gov/documents/full_text/text/2024/10/30/2024-23549.txt)
    - Quote: "Under the 2021 LCRR, all water systems must develop an initial inventory of service lines using available records, make it publicly accessible or available, and submit it to the State by October 16, 2024."
  - EPA, "Compliance Advisory: Failure to Comply with Certain New Safe Drinking Water Act Lead and Copper Rule Requirements May Result in Federal Enforcement", October 2024, last updated Jan 29, 2026. https://www.epa.gov/enforcement/compliance-advisory-failure-comply-certain-new-safe-drinking-water-act-lead-and-copper
    - Quote: "By October 16, 2024, a water system must submit an initial service line inventory or demonstrate the absence of lead service lines."
- **LCRI: replacement within 10 years, compliance date November 1, 2027.** Same Federal Register document.
  - Quote: "Water systems are required to complete replacements within 10 years of the LCRI compliance date."
  - Quote: "Community water systems and non-transient non-community water systems must comply with the requirements of this subpart no later than November 1, 2027, except where otherwise specified in Sec. Sec. 141.81, 141.84, 141.85, 141.86, and 141.90"
  - Quote: "Effective date: This final rule is effective on December 30, 2024."
  - EPA, "Lead and Copper Rule Improvements", last updated Dec 29, 2025. https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements
    - Quote: "On October 8th, the EPA issued a final rule requiring drinking water systems across the country to identify and replace lead pipes within 10 years."
- **Any 2025 or 2026 change to LCRI: none found.**
  - A Federal Register API search (EPA, term "Lead and Copper", published from Jan 21, 2025) returned 3 documents. None is a proposed or final rule changing the LCRI. The only drinking water deadline change found is a proposed rule for PFOA and PFOS (May 20, 2026).
  - EPA's newest LCRI news release still treats the 2024 rule as in force. EPA, "EPA Releases New Guidance to Reduce Lead Exposure in Drinking Water, Protect American Children", Aug 21, 2026. https://www.epa.gov/newsreleases/epa-releases-new-guidance-reduce-lead-exposure-drinking-water-protect-american
    - Quote: "EPA is releasing two documents, Access Tips and Service Line Inventory Tips, to provide practical information to help water systems and states implement the Lead and Copper Rule Improvements (LCRI)."
  - This is a search result, not proof that nothing changed. Re-check before the page states the 2027 date as settled.

### 3. Lead and children's health

- CDC, "About Childhood Lead Poisoning Prevention", published May 15, 2024, updated and reviewed Nov 25, 2026. https://www.cdc.gov/lead-prevention/about/index.html
  - Quote: "No safe blood lead level (BLL) in children has been identified."
  - Quote: "Even low levels of lead in blood are associated with developmental delays, difficulty learning, and behavioral issues. The effects of lead poisoning can be permanent and disabling."
  - Quote: "CDC estimates that approximately 500,000 children in the United States have BLLs at or above the BLRV." (The BLRV is 3.5 micrograms per deciliter, per the same page.)
- EPA, Federal Register LCRI text (above). Quote: "There is no safe level of lead in drinking water."
- EPA, LCRI page (above). Quote: "There is no safe level of lead exposure."
- **Rewording for our UI (rule H4 bans "safe").** Use CDC's second sentence as is, because it has no banned word: "Even low levels of lead in blood are associated with developmental delays, difficulty learning, and behavioral issues." If one line must carry the first idea, write: "CDC has not found any blood lead level in children that is without harm." Cite the CDC page.

### 4. Flood

- **One inch of water.** FEMA, "Flood Insurance Protects You All Year Long" (fact sheet, West Virginia disaster 4756), release date Feb 23, 2024. https://www.fema.gov/print/txt/node/674251 (page: https://www.fema.gov/fact-sheet/flood-insurance-protects-you-all-year-long)
  - Quote: "Even just one inch of water can cause $25,000 of damage to your home."
  - Quote: "Of more than 3,000 counties in the United States, 99% experienced a flood event from 1996 to 2022."
  - Quote: "If you live in a high-risk area and have a federally backed mortgage, your mortgage lender requires you to have flood insurance."
- **Claims outside high-risk areas.** Same FEMA fact sheet. Quote (capitals in the original): "AN AVERAGE OF 40% OF NATIONAL FLOOD INSURANCE PROGRAM (NFIP) CLAIMS COME FROM OUTSIDE HIGH-RISK FLOOD AREAS."
  - Caution: other FEMA pages seen only as search snippets give "More than 20 percent" and "More than 25 percent" for the same idea. FEMA's own figure is not consistent. If the page uses one, quote it with its page and date.
- **Average claim payout, and why insurance matters.** GAO, "Flood Insurance: Congressional Action Could Help Increase Coverage for At-Risk Properties", GAO-27-108012, October 2026. https://files.gao.gov/reports/GAO-27-108012/index.html
  - Quote: "For flood-related events from 2015 to 2025, the average inflation-adjusted disaster assistance payment was approximately $3,500. Over the same period, the average inflation-adjusted NFIP claim payment for residential policies was approximately $88,700."
  - Quote: "As of April 2026, 86 percent of high-risk properties did not have National Flood Insurance Program (NFIP) coverage."
  - Quote: "an estimated 43 percent of properties in SFHAs had flood insurance, compared with 2 percent outside those areas."
  - Quote: "GAO's analysis of First Street data indicates that about 13 million high-risk properties are outside FEMA SFHAs."
  - For the sample address's parish, quote: "An estimated 52 percent of its high-risk properties have NFIP coverage." (said of Orleans Parish, Louisiana)
- FloodSmart's "average payment for all claims" for 2020 to 2024: **not verified** (floodsmart.gov could not be reached). Leave it out.
- **Flood disclosure to buyers and renters.** No official count of states was fetched.
  - FEMA's July 2022 model state disclosure guide (https://www.fema.gov/sites/default/files/documents/fema_state-flood-risk-disclosure-best-practices_07142022.pdf) returned 403. Its search snippet says no federal statute requires sellers to disclose flood risk. **Not verified.**
  - Non-governmental source: NRDC, "How States Stack Up on Flood Disclosure", first published Aug 19, 2024, updated Dec 2, 2026. https://www.nrdc.org/resources/how-states-stack-flood-disclosure
    - Quote: "Since 2018, 13 states (Connecticut, Florida, Hawaii, Maine, Maryland, New Hampshire, New Jersey, New York, North Carolina, Pennsylvania, South Carolina, Texas, and Vermont) have acted to improve their laws".
    - Quote: "More than a quarter of states still have no statutory or regulatory requirement that a seller must disclose a property's flood risks or past flood damage".
    - Quote, for 2018: "Twenty-one states had no statutory or regulatory requirement that a seller had to tell a buyer about a property's history of flood damage, or even whether the property sat in a floodplain."
    - Label it as NRDC, an advocacy group, if used.

### 5. Radon

- EPA, "Health Risk of Radon", last updated June 24, 2026. https://www.epa.gov/radon/health-risk-radon
  - Quote: "Radon is responsible for about 21,000 lung cancer deaths every year. About 2,900 of these deaths occur among people who have never smoked."
  - Quote: "The Agency's updated calculation of a best estimate of annual lung cancer deaths from radon is about 21,000 (with an uncertainty range of 8,000 to 45,000)". The estimate is from 2003, per the same page.
  - Quote: "Radon is the number one cause of lung cancer among non-smokers, according to EPA estimates."
- **Share of homes above the action level (often cited as "1 in 15"): not verified.** It appeared only in search snippets (an ATSDR profile on NCBI citing EPA's 1992 survey, and non-government sites). The EPA pages fetched in this run do not state it. Leave it out, or fetch the ATSDR text first.

### 6. How many people move, buy or rent each year

- **Movers.** Census Bureau, "United States Migration/Geographic Mobility At A Glance: American Community Survey 1-Year Estimates", page last revised Oct 30, 2026. https://www.census.gov/topics/population/migration/guidance/acs-1yr.html
  - Quote: "The percentage of movers to a different residence in 2025 was 11.6 percent, lower than 11.8 percent in 2024."
  - The page gives no count of people. Do not compute one for the page without fetching table B07001.
- **New homes sold.** Census Bureau and HUD, "Monthly New Residential Sales, October 2026", Nov 25, 2026, CB26-188. https://www.census.gov/construction/nrs/current/index.html
  - Quote: "Sales of new single-family houses in October 2026 were at a seasonally-adjusted annual rate of 701,000".
- **Existing-home sales: not verified.** No official source was found. The usual source is the National Association of Realtors, which is not a government source.
- **Renter households.** Census Bureau, "Quarterly Residential Vacancies and Homeownership, Third Quarter 2026", Oct 28, 2026, CB26-161. https://www.census.gov/housing/hvs/files/currenthvspress.pdf
  - Table 3 (estimates in thousands): renter-occupied units, third quarter 2026: 46,251 (that is, about 46.3 million).
  - Quote: "Owner-occupied housing units made up 58.6 percent of total housing units, while renter-occupied units made up 30.9 percent of the inventory."

### 7. What one check saves

- **Replacing a lead service line (EPA).** Federal Register LCRI text (above).
  - Quote: "The EPA estimates the cost of removing the customer-owned portion of a service line to range from $1,920 to $5,400, with a central tendency (median) of $3,273."
  - Quote: "the EPA uses the 25th and 75th percentile values to provide a range of national costs for the final LCRI that reflect the degree of uncertainty in the average service line replacement unit cost ($6,507 and $8,519 for a full service line replacement)."
  - Quote: "the full range of service line replacement unit costs considered in the DWINSA data set is $1,248 to $15,837."
  - These are 2024 estimates from the rule's economic analysis.
- **Flood claim compared with federal aid (GAO).** See section 4: about $88,700 compared with about $3,500.
- **Radon test or fix (EPA): no dollar figure.**
  - EPA, "How much can a radon mitigation system cost?", last updated Sep 16, 2026. https://www.epa.gov/radon/how-much-can-radon-mitigation-system-cost. Quote: "Most homes can be fixed for about the same cost as other common home repairs."
  - EPA, "How do I get a radon test kit? Are they free?", last updated Aug 6, 2026. https://www.epa.gov/radon/how-do-i-get-radon-test-kit-are-they-free. Quote: "Free test kits are sometimes available from local or county health departments, or from state radon programs."
  - Dollar ranges for radon systems appeared only on commercial sites. Not used.

### Recommended figures

**First screen, the one that lands hardest:**

> After a flood, the average federal disaster aid payment was about $3,500. The average flood insurance claim paid about $88,700.

- Source: GAO-27-108012, October 2026. https://files.gao.gov/reports/GAO-27-108012/index.html
- Exact quote: "For flood-related events from 2015 to 2025, the average inflation-adjusted disaster assistance payment was approximately $3,500. Over the same period, the average inflation-adjusted NFIP claim payment for residential policies was approximately $88,700."
- Why this one: it is money, it is current, and the gap is easy to grasp. It also leads into what the letter asks about, flood damage and insurance claims. It describes national averages and no single home, so it fits rule H1.
- Runner-up, if the first screen must be about lead: "EPA estimates that there are 4 million lead service lines across the country." (EPA fact sheet, November 2025).

**How many people face this each year:**

> In 2025, 11.6 percent of people in the US moved to a different home.

- Source: Census Bureau ACS 1-year page, last revised Oct 30, 2026. https://www.census.gov/topics/population/migration/guidance/acs-1yr.html
- Exact quote: "The percentage of movers to a different residence in 2025 was 11.6 percent, lower than 11.8 percent in 2024."
- For renters, add: 46,251 thousand renter-occupied homes in the third quarter of 2026 (Census CB26-161, Table 3).

**What one check saves:**

> EPA puts the cost of replacing the owner's part of a lead service line at $1,920 to $5,400, with a median of $3,273.

- Source: Federal Register, LCRI final rule, Oct 30, 2024. https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri
- Exact quote: "The EPA estimates the cost of removing the customer-owned portion of a service line to range from $1,920 to $5,400, with a central tendency (median) of $3,273."
- Why this one: it is the cost a buyer could inherit, and asking before signing puts it on the table. Word it as the cost EPA estimates. Do not say the check saves that amount: it depends on who pays.

---

## (c) Best-in-class tools in this space

### FEMA Flood Map Service Center

- What it is: "the official public source for flood hazard information produced in support of the National Flood Insurance Program (NFIP)." https://msc.fema.gov/portal/home
- The interaction it does better: it hands over the official map. The search box says "Enter an address, a place, or longitude/latitude coordinates". A "Search All Products" page lets users "download a listing of all products resulting from a search." A buyer gets the document a lender works from. Our house shows the zone at the point but draws no map (map tiles are out of scope).

### FEMA National Risk Index, now inside RAPT

- What it is: tract and county ratings for 18 natural hazards. https://www.fema.gov/flood-maps/products-tools/national-risk-index
- Important change: "While the National Risk Index application is no longer available, key information and guidance are preserved in the following documents." The old map address, https://hazards.fema.gov/nri/map, now redirects to RAPT.
- RAPT: "RAPT has more than 100 preloaded layers with data on population, infrastructure and hazards." https://www.fema.gov/emergency-managers/practitioners/resilience-analysis-and-planning-tool
- The interaction it does better: it lays hazard ratings over population and infrastructure layers for a whole community. It is built for planners, and it says it gives "GIS capacity for state and local officials".
- What it means for us: the public NRI map is gone. Our house may be one of the few plain-language views of NRI tract ratings left for a home buyer. The page can say that, with the FEMA quote.

### First Street, via Redfin and Realtor.com (Zillow removed it)

- What it is: property-level climate risk scores. Its help pages were blocked (403). A search snippet from First Street's help centre says a Flood Factor looks at "the likelihood of 1 inch of water reaching the footprint of the largest home or building on a property at least once within the next 30 years." Not fetched, so treat it as unverified.
- The interaction it does better: a forward-looking chance for one building, over a 30-year mortgage. We show records, not predictions.
- What happened to it: HousingWire, "Zillow removes climate risk data from listings after MLS concerns", Dec 2, 2025. https://www.housingwire.com/articles/zillow-removes-climate-risk-data/ Quotes: "Zillow has begun removing climate risk data from listings on its site." and "As of Tuesday morning, both Redfin and Realtor.com were still including First Street climate data on listings." The listing service objected to "a prediction that there was a 50% probability of the home flooding this year" in places that had not flooded. That is a point in our favour: we show only what a federal or state record says, with its source and scope word.

### DC Water, Lead Free DC

- What it is: the District's lead service line program. https://www.dcwater.com/lead
- The interaction it does better: it closes the loop from lookup to repair. "Click on the Service Line Inventory Map below to see the information regarding the service line on your property." The page also leads with "Fill Out Your Right of Entry Form To Start A Replacement". Our water system request asks for a schedule; DC Water lets the owner start a replacement.
- Chicago does a similar thing with free water tests: "Any Chicago resident concerned about lead in their home's water, may request a free water test by a certified lab." https://www.leadsafechicago.org/water

### Three new features

None of these needs a key or a login. None shows or stores an address. Each fits in a few hours.

1. **The pipe seance (rank 1).** For an address outside New York, or a line the inventory has "not yet identified", the basement ghost asks the visitor to go and look at the pipe where it enters the home. The page asks three short questions, for example what color the pipe is and what a scratch shows. Each answer changes the basement line to "You reported ..." and adds a line to the letter, for example "I saw a dull grey pipe that a key scratched silver. Please confirm the material in writing." The answers live only in page memory.
   - Why first: it covers the 49 states where we read no inventory. It turns the most common lead result, unknown, into an action. The page directs the person, which the winner patterns note as a strong move.
   - Basis: EPA runs a step-by-step guide for this, "Protect Your Tap: A Quick Check for Lead", described as "an online step-by-step guide to help people identify lead pipes, called lead service lines, in their homes." https://www.epa.gov/ground-water-and-drinking-water/protect-your-tap-quick-check-lead
   - Before building: fetch the guide's actual steps and quote them in docs/sources. They were not read in this run.
   - Honesty: the line says "you reported", never that the pipe is lead-free, and it never uses a banned word (H2, H4).
2. **Answer the ghosts (rank 2).** After the seller or landlord replies, the visitor ticks each question in the letter as answered in writing and can type a short note. The ghost for that question dims to "Answered in writing", and the printed letter gets a second page listing what is still open.
   - Why: no competitor follows the question to an answer. It makes the letter a checklist that leads to signing.
   - Privacy: nothing leaves the page, and the notes are never saved.
3. **Two houses side by side (rank 3).** The visitor types a second address. The page draws two small houses labelled "House A" and "House B", never with their addresses, and lists only the ghosts that differ. A buyer choosing between two homes sees which records set them apart.
   - Why: every tool above shows one property at a time.
   - Uses only the existing sources and the existing 24-hour in-memory cache. Counts against the same rate limits.

---

## Sources

All fetched Dec 3, 2026. Pages that failed are marked.

Local files (read Dec 3, 2026):
- C:/Hackathons/Kiroween 2026/winner-patterns.md
- C:/Hackathons/Kiroween 2026/winner_patterns.md
- C:/Hackathons/Kiroween 2026/past_winners_2025.md
- C:/Hackathons/Kiroween 2026/past_winners_code_with_kiro_2025.md
- C:/Hackathons/Kiroween 2026/Rules.md (Costume Contest text, line 69)

Winners:
- https://devpost.com/software/seance (HTTP 403)
- https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark (HTTP 403)
- https://devpost.com/software/faxi-16iecy (HTTP 403)
- https://devpost.com/software/zombie-blaster (HTTP 403)
- https://kiroween-2025.devpost.com/project-gallery (HTTP 403)
- https://kiroween.devpost.com/project-gallery (HTTP 403)
- https://dev.to/victor_bash_128d907e9ba86/building-seance-my-kiroween-hackathon-experience-3pc
- https://github.com/Harpita-P/Kiro-InteractionKit
- https://web.archive.org/web/20251113053822/https://devpost.com/software/upload-drive-in
- https://kiro.dev/showcase/ (no project text in the fetch)

Lead:
- https://www.epa.gov/system/files/documents/2025-11/fact-sheet-2025-7th-dwinsa-update.pdf
- https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment
- https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri
- https://www.federalregister.gov/documents/full_text/text/2024/10/30/2024-23549.txt
- https://www.federalregister.gov/api/v1/documents/2024-23549.json
- https://www.federalregister.gov/api/v1/documents.json (search: EPA, "Lead and Copper", from 2025-01-21)
- https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-I/section-141.84 (redirected to a bot check, not read)
- https://www.epa.gov/enforcement/compliance-advisory-failure-comply-certain-new-safe-drinking-water-act-lead-and-copper
- https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements
- https://www.epa.gov/newsreleases/epa-releases-new-guidance-reduce-lead-exposure-drinking-water-protect-american
- https://www.cdc.gov/lead-prevention/about/index.html
- https://www.epa.gov/ground-water-and-drinking-water/protect-your-tap-quick-check-lead
- https://ordspub.epa.gov/ords/sfdw_rest/r/sfdw/sdwis_fed_reports_public/service-line-inventory (timed out)

Flood:
- https://www.fema.gov/print/txt/node/674251
- https://files.gao.gov/reports/GAO-27-108012/index.html
- https://www.nrdc.org/resources/how-states-stack-flood-disclosure (non-governmental)
- https://www.fema.gov/sites/default/files/documents/fema_state-flood-risk-disclosure-best-practices_07142022.pdf (HTTP 403)
- https://www.floodsmart.gov/cost-flooding (HTTP 403)
- https://floodsmart.gov/flood-zones-and-maps/what-is-my-flood-risk (did not resolve)
- https://agents.floodsmart.gov/articles/understanding-fundamentals-real-cost-flooding (did not resolve)

Radon:
- https://www.epa.gov/radon/health-risk-radon
- https://www.epa.gov/radon/how-much-can-radon-mitigation-system-cost
- https://www.epa.gov/radon/how-do-i-get-radon-test-kit-are-they-free
- https://www.epa.gov/sites/default/files/2016-12/documents/2016_a_citizens_guide_to_radon.pdf
- https://www.epa.gov/radon/national-radon-action-plan-strategy-saving-lives
- https://www.ncbi.nlm.nih.gov/books/NBK158786/ (no text returned)

Census:
- https://www.census.gov/topics/population/migration/guidance/acs-1yr.html
- https://www.census.gov/construction/nrs/current/index.html
- https://www.census.gov/housing/hvs/files/currenthvspress.pdf
- https://www2.census.gov/programs-surveys/demo/tables/geographic-mobility/time-series/historic/hst_mig_a_1.xlsx (ends at 2023, not used)
- https://api.census.gov/data/2025/acs/acs1 (asks for a key, not used)

Tools:
- https://msc.fema.gov/portal/home
- https://www.fema.gov/flood-maps/products-tools/national-risk-index
- https://hazards.fema.gov/nri/map (redirects to the RAPT page)
- https://www.fema.gov/emergency-managers/practitioners/resilience-analysis-and-planning-tool
- https://firststreet.org/risk-factor (terms page only)
- https://help.firststreet.org/hc/en-us/articles/360048263033-Flood-Factor-probabilities-The-likelihood-of-water-reaching-a-home (HTTP 403)
- https://www.housingwire.com/articles/zillow-removes-climate-risk-data/
- https://www.dcwater.com/lead
- https://www.leadsafechicago.org/
- https://www.leadsafechicago.org/water
- https://sli.chicagowaterquality.org/ (certificate error)
