# Phase 1 — Pull (agentic SDLC)

Phase 1 materializes one Surf work item in the **workstore** and forces an explicit **routing decision** before any implementation work. No code changes in the implementation repo.

## Prerequisites (soft)

Run **`bluesurf doctor`** when pull fails, workstore paths are unclear, or session errors appear. It is not required before every pull.

From an **implementation repo in git**: `.surf/project.toml` at the **git root** (`bluesurf init`). Use **`--cwd <repo>`** when the shell is not at that root.

## Command

```bash
bluesurf ticket <CODE> [--cwd <implementation-repo>] [--json]
```

Success criteria:

- `{workstore}/Tickets/{CODE}/detail.md` exists
- `{workstore}/Tickets/{CODE}/pull.json` exists (same schema as `--json` stdout on success)

## pull.json (schema_version 1)

Written **last**, after `detail.md` and attachments, so attachment paths are final.

| Field | Meaning |
| --- | --- |
| `ok` | `true` on success |
| `code` / `project_code` | Ticket key and resolved Surf project |
| `work_item_id` | Surf work item id |
| `status_name` / `sprint_name` | From Surf at pull time |
| `pulled_at` | ISO timestamp |
| `note_path` / `manifest_path` | Absolute paths |
| `attachments` | `[{ path, name }]` |
| `tags` | Surf tag names |
| `bugs_detected` | Whether bugs-detected tag is present |
| `next_step` | `diagnose` \| `ask_user` \| `grill` \| `implement` |
| `ticket.after_pull` / `bugs_detected_tag` / `description` | Merged config snapshot |
| `warnings` | e.g. `validation_dir_present` when `validation/` already exists |

### Routing (`next_step`)

1. **Bugs Detected** tag (configurable) → `diagnose` — always wins over `ticket.after_pull`.
2. Else `ticket.after_pull`: `grill` → `grill`, `implement` → `implement`, `ask` → `ask_user`.

Agents should treat `next_step` as the harness routing hint, then **stop**. Do not start coding in Phase 1.

## Human vs agent output

| Mode | Behavior |
| --- | --- |
| Default | Human lines (`Wrote …`); stderr **Warning** when `validation/` exists |
| `--json` | Pretty JSON on **stdout**; errors as `{ schema_version, ok: false, error }` |

## Re-pull

- Refreshes `detail.md` and `attachments/`; keeps `validation/` if present.
- Sets `warnings: ["validation_dir_present"]` and prints a stderr warning.

## Traceability

| Artifact | Phase 2+ consumer |
| --- | --- |
| `detail.md` | Grill / plan / implement scope |
| `## Comments` (bugs tag) | diagnosing-bugs → implement |
| `pull.json` | Routing without re-parsing tags |
| `validation/` | functional-test (do not delete on re-pull) |

## Agent must not (Phase 1)

- Edit the implementation repo
- Skip harness **AskQuestion** when `next_step` is `ask_user`
- Recommend grill when `next_step` is `diagnose`

See **bluesurf-ticket** skill (Pull section) and `docs/cli-spec.md`.