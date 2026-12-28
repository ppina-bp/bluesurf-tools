---
name: bluesurf-sprint
description: >-
  Writes the sprint note (pending/done tables) to the workstore via bluesurf
  sprint. Use for "sprint note", /bluesurf-sprint. List tickets: bluesurf-mine.
  Previous sprint review: bluesurf-sprint-review.
---

**CLI:** `bluesurf sprint current note` (default). Other selectors: `sprint previous note`, `sprint <N> note`.

**Expired session:** run `bluesurf login` (up to 6 minutes); retry once.

1. Run `bluesurf sprint note` or `bluesurf sprint current note`.
2. Done when `Sprints/Sprint N.md` exists with **Pending** and **Done** tables.

Stop after the note is written unless asked to pull a ticket.