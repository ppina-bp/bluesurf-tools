---
name: bluesurf-mine
description: >-
  Lists the Blue Surf (Surf) tickets assigned to the user. Read-only. Use for
  "my tickets", "what's assigned to me", or /bluesurf-mine.
---

**CLI:** `bluesurf sprint current mine --json` (this sprint). Cross-sprint: `bluesurf sprint all mine --json` and `bluesurf sprint list --json`.

**Expired session:** run `bluesurf login` (up to 6 minutes); retry once after `Signed in`.

1. Run the command above.
2. Parse JSON: sprint `mine` returns rows; `all mine` returns `{ sprint, items[] }` groups.
3. Answer from the list. Open means status without `DONE`.

Do not pull a ticket unless asked (**bluesurf-ticket**).