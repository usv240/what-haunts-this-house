---
inclusion: fileMatch
fileMatchPattern: "**/*.{tsx,jsx,css,scss,svg}"
---

# Design

- Costume-grade. The haunted house is the interface, and the spooky design serves the function. Every ghost stands for one record.
- Mobile first:
  - design for a 360 px wide screen first, then widen;
  - touch targets are at least 44 px;
  - the address field and the first ghost are visible without scrolling on a phone.
- The house is drawn in code with SVG and CSS. No raster house images and no map tiles.
- Each ghost's form comes from its hazard, and its motion explains the hazard:
  - the flood ghost rises from the floorboards;
  - the wildfire ghost is smoke at the eaves;
  - the hurricane ghost pulls at the shutters;
  - the lead line ghost waits under the sink;
  - the radon ghost seeps up through the cellar floor.
  - The disaster history is not a ghost and is never called "quiet": the attic card gives the count of distinct declarations, and the door frame shows one tally mark per declaration, grouped by fives, drawn still.
  - Other hazards follow the same idea: the form says where the hazard enters the house.
- Quiet rooms are drawn, lit and empty, with a label naming what was checked.
- Reduced motion:
  - when `prefers-reduced-motion: reduce` is set, all animation and transitions stop, and each ghost shows its final pose;
  - no information is carried by motion alone.
- Light and dark:
  - light is the default for a first visit; a "Night" toggle switches to dark in one press, and the choice is remembered in `localStorage` under one key, `whth-theme`, holding only "night" or "light";
  - both meet WCAG 2.2 AA contrast for text, at 4.5:1 for body text;
  - the drawing stays legible in both.
- Accessibility:
  - each ghost is a focusable control with an accessible name made of the ghost's name and its record;
  - opening it shows the source panel;
  - the house has a text equivalent: the list of ghosts and quiet rooms in order.
- Type is calm and plain, with system fonts or one web font at most. Follow copy.md for wording.
- Print: the letter prints cleanly on its own, without the house.
