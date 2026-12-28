# Spike — comment attachments

Surf comment publish uses `POST /api/WorkItem/{workItemId}/comment` with multipart. v1 CLI always sent `comment` JSON; attachments need the **file part field name** the SPA uses.

## Run capture

```bash
node scripts/spike-comment-attach.mjs RLD-XXX
```

1. Finish SSO if prompted (persistent `.chrome-profile`).
2. In Surf, post a comment on that ticket **with at least one image or video** attached.
3. Return to the terminal and press Enter.

Output: `.scratch/comment-attach-capture.json` — inspect `fileFields` for the multipart `name=` of file parts.

## Wire the CLI

If the field is not `files`:

```bash
export BLUESURF_COMMENT_FILE_FIELD='theNameFromCapture'
```

Re-run:

```bash
bluesurf comment RLD-XXX --body-file validation/surf-comment-draft.md --attach path/to/shot.png
bluesurf comment RLD-XXX --yes --body-file …  # after harness confirm
```

Update [design.md](../design.md) with the confirmed field name after the first successful publish.