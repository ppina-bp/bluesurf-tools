---
name: bluesurf-tag
description: >-
  Adds or removes tags on a Blue Surf (Surf) ticket. Always previews and asks
  before changing anything, because the team sees tags on the board. Use when
  the user wants tags changed on a ticket: "add Loader to RLD-388", "remove Bugs
  Detected from 387", "tag PRY-100 with Agreements", or /bluesurf-tag.
---

Repo: `~/Projects/bluesurf-tools`. Session is `.surf-cookies.json` there, loaded into headless Chromium.

**Expired session:** if a command fails with "session expired", sign in again yourself; don't just tell the user to. Run `bluesurf login` from the CLI (allow up to 6 minutes). It opens a Chromium window and exits by itself once the user is signed in; no Enter needed. Tell the user to finish SSO in that window. When it prints `Signed in`, retry the original command once. If login exits non-zero (window closed or timed out), stop and tell the user.

## Tags

1. Work out the ticket key, tags to **add**, and tags to **remove**. Tag names are case-insensitive exact matches to the project's tag list.
2. **Preview:** `bluesurf ticket RLD-388 tag --add Loader --remove "Old Tag"` (no `--yes`). It prints `Would update RLD-388 tags: +Loader, -Old Tag` and changes nothing. Unknown tag names fail with project options. Already-present adds and absent removes show as skipped in the preview.
3. **Confirm:** ask with the harness question tool (`AskUserQuestion` in Claude Code, `AskQuestion` in Cursor), showing the exact `+`/`-` list for that ticket. One question per ticket batch; never skip this step.
4. **Apply:** same command with `--yes`. Done when it prints `Updated RLD-388 tags: …`.

Never change tags on a ticket the user did not name. Tag changes are the only write this skill makes; it does not pull notes or touch the workstore.