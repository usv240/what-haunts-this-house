# Judges: the full walk-through

Moved from the README on Dec 4, 2026, unchanged. The README keeps the short steps.

## Judges: try it
![The first screen at 1440 px: the EPA number, the empty house with the address form on its doorstep, and New here](screenshots/first-screen-1440.png)

1. The first screen shows the EPA number with its source, the CDC line, an empty drawn house with the address form on its doorstep, and "New here?" beside it. "What this page reads and keeps" is closed fine print under the form. Press any "i" for a plain definition.
2. Press **Sample: 1300 Perdido St, New Orleans**. The sample plays recorded public replies, with no network call, so it works even if a source is down. The house wakes up in stages: a status list ("The records, as they arrive") moves each source from Waiting to Reading to Answered, each room lights as its source answers, and the ghosts enter one after another. The disaster declarations are tally marks on the attic door frame, one per declaration, with their count on the attic card.
3. Press **Sample: 16 Example Ave, New York (edited)** to see the service line ghost in the basement. That address and its inventory row are edited so they point to no real home. In the basement card, press **Check the pipe yourself** for the Pipe Test: EPA's Protect Your Tap steps, then "What did you find?". EPA's result for your choice shows, and your answer is added to the request to the water system. It stays in the page's memory.
4. Type your own US address. Your browser asks each public source directly. In the seven water systems that publish a layer (Philadelphia, San Antonio, Dallas, Denver, Detroit, DC Water and Pittsburgh), the basement card also counts the service lines listed within 250 meters of the address, by class, with a link to the system's own lookup page. When the server version answers, each ghost may then say one short line in its own voice, marked "Written by a model." right after it. The record lines and the letter are always templates.
5. Press any ghost, quiet lamp or list entry to open its source panel: the record as the source sent it, its version, and a link to the public record.
6. Scroll to "Questions to ask before you sign" for the letter to the seller or landlord. Copy or print it.

The "Night" button switches to the dark theme, and the page remembers the choice: it stores one value, `whth-theme`, holding "night" or "light". The button then reads "Day". With reduced motion set in your system, the ghosts stand still in their final pose.

### If the live link is blocked

The samples need no network call after the page loads: they read recorded replies built into the page. Screenshots taken by `scripts/visual-check.ts` are in [screenshots/](screenshots/), for example the Perdido sample at 1440 px: [docs/screenshots/perdido-1440.png](screenshots/perdido-1440.png).

### Offline path

These need a clone and Node.js 22.18 or later. The first two need no `npm ci`. The output below was measured on Dec 4, 2026.

```
npm run check:fixtures
```

Expected: `fixtures ok`.

```
npm run evidence:verify
```

Expected: `evidence log ok: 89 entries` on Dec 4, 2026. The number grows as tasks are logged.

```
npm ci
npx vitest --run --no-file-parallelism --maxWorkers=1 packages/records/test
```

Expected: `Test Files  20 passed (20)` and `Tests  325 passed (325)`. Tests never call the network: `tests/setup/no-network.ts` replaces `fetch` with a function that throws.

