---
name: bluesurf-sprint-review
description: >-
  Writes the sprint review note for a past sprint in the workstore. Use for
  sprint review, review last sprint, or /bluesurf-sprint-review.
---

**CLI:** `bluesurf sprint previous review` (default target: sprint N−1). Explicit: `bluesurf sprint <N> review`.

**Expired session:** run `bluesurf login` (up to 6 minutes); retry once.

1. Run `bluesurf sprint previous review` or name a sprint number.
2. Done when `Sprints/Sprint N.md` has H1 `# Sprint N Review`, or the command reports no tickets on that sprint.

Answer "how did last sprint go" from the note tables. Current sprint note: **bluesurf-sprint**.