# Spec 02: The ghost house. Design

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | Kiro | First draft, against requirements rev 0.1. |
| 0.2 | 2026-12-03 | Kiro | Room markers (section 5) and the visual check (section 8), against requirements rev 0.2. |
| 0.3 | 2026-12-03 | Kiro | Section 9, the explaining lines, and the night theme in the visual check (section 8), against requirements rev 0.3. |

## 1. Overview

`packages/web` is a Next.js 15 app with one page. The page is a client component. It gets a `RecordsClient` at build time:

| Build | `WHTH_MODE` | `RecordsClient` | Next output |
|---|---|---|---|
| Static site, GitHub Pages | `direct` | `directClient()`: `createRecordsService` in the page (spec 01 section 18) | `output: 'export'`, `basePath: '/what-haunts-this-house'`, `pageExtensions: ['tsx']`, so the route files (`route.ts`) are left out |
| Server, Amplify Hosting | anything else | `routeClient()`: POST to `/api/records` and `/api/claims` | default, with the route handlers |

```ts
interface RecordsClient {
  lookup(address: string): Promise<RecordsResponse>;
  claims(zip5: string): Promise<ClaimsFacts>;
}
```

Samples always use `sampleClient(name)`: `createRecordsService` with a `FixtureHttp` that answers from fixture JSON imported into the bundle, a real clock and the silent logger. An unrecorded URL answers with a failure, which the page shows as the 02:2.5 message.

## 2. Layout

```
packages/web/
  app/layout.tsx          html, metadata, CSP meta tag (static build), theme class
  app/page.tsx            renders <App/>
  app/globals.css         themes, layout, ghosts, motion, reduced motion, print
  app/api/records/route.ts, app/api/claims/route.ts, app/api/words/route.ts   server build only
  src/App.tsx             form, samples, state machine: idle, loading, refused, shown
  src/House.tsx           the SVG house, rooms, ghosts, quiet rooms
  src/ghosts.tsx          one SVG form per ghost kind
  src/rooms.ts            roomFor(item): Room, ghostName(item): string  (pure)
  src/SourcePanel.tsx     the dialog
  src/Toggletip.tsx       the "i" button
  src/terms.ts            the term definitions (pure)
  src/view.ts             viewModel(bundle): the ordered lists the page draws (pure)
  src/clients.ts          directClient, routeClient, sampleClient
  src/direct/jsonp.ts, src/direct/http.ts, src/direct/service.ts   spec 01 task 16
  src/samples.ts          the two samples, built from fixtures/
  test/*.test.ts(x)
```

## 3. Rooms and names (`rooms.ts`)

`roomFor` is a total function over `FindingKind`, `QuietKind` and `HazardCode`, by the table in 02:3.2. `ghostName` gives one fixed name per kind:

| Item | Name |
|---|---|
| Service line, lead or galvanized | The Pipe Keeper |
| Service line, unknown | The Unnamed Pipe |
| Radon | The Cellar Breath |
| Flood zone | The Floorboard Tide |
| HRCN | The Shutter Puller |
| SWND | The Gust at the Door |
| TRND | The Funnel in the Chimney |
| HAIL | The Roof Drummer |
| LTNG | The Spark on the Ridge |
| WFIR | The Smoke at the Eaves |
| CWAV | The Frost on the Glass |
| HWAV | The Heat in the Walls |
| WNTW | The Snow on the Sill |
| ISTM | The Ice on the Wires |
| IFLD | The Rising Water |
| CFLD | The Salt Tide |
| TSUN | The Long Wave |
| ERQK | The Shaking Ground |
| LNDS | The Sliding Hill |
| AVLN | The Snow Slide |
| VLCN | The Ash Fall |
| DRGT | The Dry Well |

Quiet rooms are named by the record: "Flood zone", "Lead service line", "Radon zone", "Disaster declarations", or the hazard name from the National Risk Index.

## 4. View model (`view.ts`)

`viewModel(bundle)` returns `{ ghosts: GhostView[], quiet: QuietView[], byRoom: Record<Room, ...>, checked, messages, floodInsurance: boolean, quietHouse: string | null }`. Every view carries the item itself, so the panel shows the record unchanged. P02.1 to P02.5 test `viewModel` and the rendered HTML from `renderToStaticMarkup`.

## 5. Drawing

- One `<svg viewBox="0 0 400 520" role="img" aria-labelledby>` with the house outline, roof, attic beam, walls, windows with shutters, floorboards, basement with the service pipe from the street to the sink, cellar floor and yard.
- Ghost buttons are HTML buttons placed over the SVG by room, so they are real focusable controls. Each holds its own small inline SVG form from `ghosts.tsx`.
- Motion lives in CSS keyframes on the ghost's class: `rise` for floods, `drift-up` for smoke and radon, `tug` for shutters, `sway` for wind, `shake` for earthquake, `drip` for the pipe. `@media (prefers-reduced-motion: reduce)` sets `animation: none; transition: none` everywhere, and each ghost's resting transform is its final pose.
- The attic beam carries one tick per decade with a declaration, labeled by year, drawn still. The marks come from the disaster letter fact's record; with no letter fact, the beam is bare.
- Room markers (02:3.8): each room with an item gets a numbered circle at a fixed spot in viewBox units (`MARKER_AT` in House.tsx). Each spot lies outside every ghost button's box at every slot count the room can hold, from 360 px wide up, where a 60 by 66 px ghost is largest against the drawing (P02.6). The basement ghost row sits at 84 percent so the basement marker fits under it. The street label is two short lines, clear of the service line ghost. Room labels live only in the numbered room cards.
- Themes: CSS custom properties on `:root` and `.night`. Colours are chosen to meet 4.5:1 for text in both.

## 6. Accessibility

- The source panel is a native `<dialog>` opened with `showModal()`, labelled by its heading. Escape and the close button close it, and focus returns to the opener.
- The toggletip is a button with `aria-expanded` and a `role="status"` region that gets its text when opened.
- An axe-core scan runs in Vitest on the static HTML rendered by `renderToStaticMarkup` into jsdom, for the idle page and both samples. Colour contrast cannot be computed in jsdom, so the palette is checked by a unit test that computes the WCAG contrast ratio of every text and background pair in both themes from the CSS variables.

## 7. Content Security Policy (static build)

`default-src 'self'; script-src 'self' 'unsafe-inline' https://geocoding.geo.census.gov; connect-src 'self' https://hazards.fema.gov https://services.arcgis.com https://www.fema.gov https://health.data.ny.gov https://geodata.epa.gov; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'self'`. Next's static export inlines its bootstrap script, which needs `'unsafe-inline'` for scripts.

## 8. Testing

| Id | Test |
|---|---|
| P02.1 | `viewModel` and `House` markup on generated bundles (spec 01 arbitraries) |
| P02.2 | rendered markup: every ghost and quiet room has an https link in its panel data |
| P02.3 | rendered text of `App` with a generated bundle, scanned for the H4 words, dashes and "!" |
| P02.4 | rendered markup with `floodInsuranceStatement` true and false |
| P02.5 | rendered markup of a bundle with no finding |
| 02:7.6 | axe-core on the idle page and both samples |
| 02:7.4 | contrast ratios from the CSS variables |
| P02.6, 02:3.8 | `packages/web/test/layout.test.tsx`: marker boxes against generated ghost counts and widths; marker and card numbers match on both samples |
| 02:7.5 | `scripts/visual-check.ts` in CI: headless Chrome on the static build at 390, 768 and 1440 px with reduced motion, on the first screen and both samples. It fails on any overlap of text, ghost buttons and markers, or on sideways scroll. The screenshots are a CI artifact. |
| 02:7.7 | The same script, in both themes, also with the first ghost's source panel open. It runs axe-core from `node_modules` in the page with colour contrast on (the check bypasses the page's CSP for that one script). For each ghost it scrolls it into view, checks it is at least 44 px, inside the drawing and not faded, and compares its body fill and its outline with the fill of the first drawn shape behind its centre (both sky stops for the sky). It counts running animations with `document.getAnimations()`: zero with reduced motion, and more than zero with no preference. |
| P02.7, P02.8, 02:1.6, 02:3.10, 02:3.11, 02:4.5 | `packages/web/test/explain.test.tsx` |

## 9. Explaining lines (`explain.ts`, requirements rev 0.3)

All pure, built only from the bundle. No new source and no new field.

| Function | Shown in | Built from |
|---|---|---|
| `raisedBy(finding, scopeWord)` | the room card under the ghost chip, the list of ghosts, the source panel | the hazard `name` and `rating`; `FLD_ZONE`; zone 1 and the scope word; the service line `match` ("this street" for a street-level match, H3) |
| `ratingRule(item)` | the source panel of every risk index item | `name`, `rating` and `RISK_RATNG` from the item's record |
| `floodChip(quiet)`, `floodQuietNote(bundle, quiet)` | the flood zone chip ("zone X, outside the high-risk area"); the ground floor card, the list of quiet rooms and the source panel | `FLD_ZONE` and `SFHA_TF`; the inland and coastal flooding ghosts' own lines; the NFIP claims fact's own line; the disaster record's `type: Flood` count with the scope word |
| `serviceLineNote(bundle)` | a note in the basement card, which numbers the room even when it holds nothing else | the `nylsl` checked row (skipped with `NYLSL_OUTSIDE_NY`); the water system letter fact (H9 wording) or the `water` checked row; EPA's Lead and Copper Rule Revisions page (docs/sources/verified.md Part 7) |

`NY_ONLY_FIRST_SCREEN` and `LCRR_LINE` sit in the hero, with the link to the EPA page.
