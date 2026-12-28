---
name: bluesurf-comment
description: >-
  Previews or publishes a Surf ticket comment with optional image/video attachments.
  Phase 4 writes draft + preview only; Phase 5 deliver publishes per ticket.comment.on_handoff.
  Use for "post on RLD-388 …", /bluesurf-comment, or publishing acceptance from validation/.
---

Repo: `~/Projects/bluesurf-tools`. Session under `~/.local/share/bluesurf/session/`.

**Expired session:** run `bluesurf login` (up to 6 minutes); user finishes SSO; retry once.

## Attachments (v1)

- Repeatable **`--attach path`** (png, jpg, gif, webp, webm, mp4).
- **`--attach-validation-dir path`** — reads `surf-comment-draft.md` YAML **`attach_paths`** inside that run folder.
- Limits: **10** files, **25MB** each; refuses `.env`, `storageState`, cookie paths.
- Multipart file field: `BLUESURF_COMMENT_FILE_FIELD` (default `files`). Confirm with [spike-comment-attach.md](../docs/agents/spike-comment-attach.md) if publish fails.

## Phase 4 (draft only — functional-test)

1. Write `{workstore}/Tickets/{code}/validation/run-NNN/surf-comment-draft.md` (YAML front matter + body).
2. **Preview:** `bluesurf ticket {code} comment {code} --body-file …/surf-comment-draft.md --attach-validation-dir …/run-NNN` (**no** `--yes`).
3. Save output to `comment-preview.txt`. **Do not** harness-publish in Phase 4.

## Phase 5 deliver

Read **`bluesurf config get ticket.comment.on_handoff`** (default **`ask`**):

| Value | Behavior |
| --- | --- |
| `skip` | Do not publish; keep draft + preview. |
| `publish` | Preview if draft changed since Phase 4; then **`--yes`** publish (no extra harness unless draft was revised). |
| `ask` | Harness **Publish** / **Skip** / **Revise draft** (default **Publish**). On **Revise**, edit draft, re-preview, then publish or skip. |

Steps when publishing:

1. Ticket key + body (`--body-file`, arg, or stdin). Plain text → `<p>` HTML unless body came from draft (after front matter strip).
2. **Preview** if draft changed since Phase 4.
3. When policy requires confirm — full body + attachment list in harness.
4. **Publish:** same command with **`--yes`**.

```bash
bluesurf ticket {code} comment RLD-388 --yes --body-file …/surf-comment-draft.md \
  --attach-validation-dir …/validation/run-003
```

Extra files: add `--attach path/to/extra.png`.

## Manual / out-of-band

Same preview → harness → `--yes` flow as Phase 5 when the user names the ticket outside the deliver sequence.

## JSON

`--json` on preview/publish includes `attachmentPaths` and `attachmentNames` (no buffers).

Never comment on a ticket the user did not name. Publishing does not modify the workstore except via separate ticket flows.