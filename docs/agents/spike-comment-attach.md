# Spike — comment attachments (optional)

Surf publishes comments at `POST /api/WorkItem/{workItemId}/comment`. The **CLI** attaches images/video on that same request.

## Confirmed CLI contract (default — no spike required)

| Part | Value |
| --- | --- |
| Field `comment` | `JSON.stringify({ comment: html })` |
| File parts | Name **`files`** (one part per file; Playwright sends an array when multiple) |
| Override | `BLUESURF_COMMENT_FILE_FIELD` only if Surf changes the API |

Validated **2026-12-28** on ticket `SIC-4687` with `node bin/bluesurf.mjs comment … --attach` from the `bluesurf-tools` repo.

```bash
cd bluesurf-tools
node bin/bluesurf.mjs comment SIC-4687 "preview" \
  --attach /absolute/path/a.png \
  --cwd /path/to/implementation-repo
# Add --yes only after harness confirm (Phase 5).
```

## When the SPA differs from the CLI

The **Surf UI** often posts a comment with **empty HTML** and **two `files[]` rows** (`fileDataId`, `isImage`) because the browser uploaded images **before** the comment POST. Network capture on that POST may show **no file bytes** in the body — that does **not** mean the CLI is wrong.

Use this spike only when `bluesurf comment --yes --attach` fails or Surf changes multipart shape.

## Optional capture script

```bash
node scripts/spike-comment-attach.mjs SIC-4687
```

1. Chromium opens with repo `.chrome-profile` (SSO if needed).
2. Post a comment with images in the **UI** (for debugging UI upload URLs).
3. Script exits after the comment POST (or press Enter).

Output: `.scratch/comment-attach-capture.json` — lists POST URLs; `multipart.fileFields` is often empty for UI-driven posts.

If capture shows a different file part name than `files`, set `BLUESURF_COMMENT_FILE_FIELD` and update [design.md](../design.md).