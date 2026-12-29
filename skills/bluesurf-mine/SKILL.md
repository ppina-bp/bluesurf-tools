---
name: bluesurf-mine
description: >-
  Lists the Blue Surf (Surf) tickets assigned to the user. Read-only. Use for
  "my tickets", "what's assigned to me", or /bluesurf-mine.
---

**CLI:** `bluesurf sprint current mine --json` (this sprint). Cross-sprint: `bluesurf sprint all mine --json` and `bluesurf sprint list --json`.

**Expired session:** run `bluesurf login` (up to 6 minutes); retry once after `Signed in`.

1. Run the command above.
2. Parse JSON:
   - `sprint current mine` / `sprint <N> mine`: `schema_version` 2 object with `project_code`, `sprint`, `sprint_number`, and `by_type[]` (`{ type, items[] }`). Groups ordered **Bug → Issue → Task → User Story** (unknown types last); **priority** sort within each group.
   - `sprint all mine`: array of `{ sprint, items[] }` groups (newest sprint first).
3. Answer from the list. Open means status without `DONE`.

Do not pull a ticket unless asked (**bluesurf-ticket**).