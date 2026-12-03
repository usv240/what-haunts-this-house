---
inclusion: manual
---

# Judge run

Follow the README's "Judges: try it" section the way a judge would, and report each step that fails or is unclear. Use it as `/judge-run` in chat, or in a cloud session.

1. Open https://usv240.github.io/what-haunts-this-house/ and check it answers 200.
2. Press "Sample: 1300 Perdido St, New Orleans". Expect five ghosts, numbered rooms, and room cards. No network call.
3. Press "Sample: 16 Example Ave, New York (edited)". Expect the lead service line ghost in the basement.
4. Type 1300 Perdido St, New Orleans, LA 70112 only. Never type a real home address. Expect the house in under ten seconds, and model lines marked "Written by a model." a few seconds later, or the template lines if the function refuses.
5. Open a ghost's source panel, and an "i" definition.
6. Scroll to "Questions to ask before you sign". Copy the letter.
7. Press "Night". With reduced motion set, the ghosts stand still.
8. Run `npm ci`, `npm run typecheck`, `npm test` and `npm run build:pages` from a fresh clone, and give the Node.js version.

Report: each step, what was checked, what could not be checked and why, with the exact command and error. Plain English, no emojis, no exclamation marks.
