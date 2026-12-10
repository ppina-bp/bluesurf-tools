---
name: bluesurf-comment
description: >-
  Publishes a new comment on a Blue Surf (Surf) ticket. Always previews and asks
  before posting, because the team sees it. Use when the user wants to comment
  on a ticket in any wording: "post on RLD-388 that …", "comment on PRY-100",
  "tell Surf I finished testing 387", or /bluesurf-comment. Publish only in v1
  (no edit or delete of existing comments).
---

Repo: `~/Projects/bluesurf-tools`. Session is `.surf-cookies.json` there, loaded into headless Chromium.

**Expired session:** if a command fails with "session expired", sign in again yourself; don't just tell the user to. Run `bluesurf login` from the CLI (allow up to 6 minutes). It opens a Chromium window and exits by itself once the user is signed in; no Enter needed. Tell the user to finish SSO in that window. When it prints `Signed in`, retry the original command once. If login exits non-zero (window closed or timed out), stop and tell the user.

## Comment

1. Work out the ticket key and the comment text. One line can be a positional argument; longer text can be piped on stdin or written to a file for `--body-file`.
2. **Preview:** `bluesurf comment RLD-388 "short note"` (no `--yes`). It prints `Would post comment on RLD-388: …` and changes nothing.
3. **Confirm:** ask with the harness question tool (`AskUserQuestion` in Claude Code, `AskQuestion` in Cursor`), showing the ticket and the full comment body you will publish. Never skip this step.
4. **Publish:** `bluesurf comment RLD-388 --yes` with the same body (repeat the arg, `--body-file`, or stdin). Done when it prints `Posted comment on RLD-388`.

Never comment on a ticket the user did not name. Publishing comments is the only write this skill makes; it does not pull notes or touch the workstore.