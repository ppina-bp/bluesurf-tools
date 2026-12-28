# Phase 1 — Pull (agentic SDLC)

Phase 1 materializes one Surf work item in the **workstore** and forces an explicit **routing decision** before any implementation work. No code changes in the implementation repo.

## Prerequisites

**Phase 0 — Ready to pull:** [`phase-0-ready.md`](phase-0-ready.md). Ideally `bluesurf doctor --cwd <repo> --json` exits clean before the first pull in a repo; **soft policy** — run doctor when pull fails or workstore/session paths are unclear.

Use **`--cwd <implementation-repo>`** on ticket when the shell is not at the repo root.

## Command

```bash
bluesurf ticket <CODE> [--cwd <implementation-repo>] [--json]
bluesurf ticket read <CODE> detail [--cwd <implementation-repo>]   # after pull — same bytes as detail.md
```

Success criteria:

- `{workstore}/Tickets/{CODE}/detail.md` exists
- `{workstore}/Tickets/{CODE}/pull.json` exists (same schema as `--json` stdout on success)

Resolve paths once per chat — do **not** Glob the filesystem for vault folders:

```bash
bluesurf paths --cwd <implementation-repo> --ticket <CODE> --json
```

Before the first pull in a repo, `bluesurf paths --json` (no `--ticket`) is enough to confirm `workstore_root`.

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
| `paths` | Nested bundle: `implementation_repo`, `workstore_root`, `ticket_dir`, `detail_path`, `pull_path`, `plan_path`, `implementation_log_path`, `validation_dir` |
| `attachments` | `[{ path, name }]` |
| `tags` | Surf tag names |
| `bugs_detected` | Whether bugs-detected tag is present |
| `next_step` | `diagnose` \| `ask_user` \| `grill` \| `implement` |
| `ticket.after_pull` / `bugs_detected_tag` / `description` | Merged config snapshot |
| `warnings` | e.g. `validation_dir_present`, `plan_stale` when `plan.md` already exists |
| `plan_stale` | `true` when `warnings` contains `plan_stale` (re-pull with existing Phase 2 plan) |

### Routing (`next_step`)

1. **Bugs Detected** tag (configurable) → `diagnose` — always wins over `ticket.after_pull`.
2. Else `ticket.after_pull`: `grill` → `grill`, `implement` → `implement`, `ask` → `ask_user`.

Agents should treat `next_step` as the harness routing hint, then **stop**. Do not start coding in Phase 1.

## Human vs agent output

| Mode | Behavior |
| --- | --- |
| Default | Human lines (`Wrote …`); stderr **Warning** when `validation/` or `plan.md` already exists |
| `--json` | Pretty JSON on **stdout**; errors as `{ schema_version, ok: false, error }` |

## Re-pull

- Refreshes `detail.md` and `attachments/`; keeps `validation/` if present.
- Sets `warnings` with `validation_dir_present` and/or `plan_stale` when those folders/files already exist; prints stderr warnings.

## Traceability

| Artifact | Phase 2+ consumer |
| --- | --- |
| `detail.md` | Grill / plan / implement scope |
| `plan.md` | Phase 2 output; implement + functional-test spec ([`phase-2-plan.md`](phase-2-plan.md)) |
| `## Comments` (bugs tag) | diagnosing-bugs → plan.md repro + checks |
| `pull.json` | Routing without re-parsing tags |
| `validation/` | functional-test (do not delete on re-pull) |

## Agent must not (Phase 1)

- Edit the implementation repo
- Write `plan.md` or other Phase 2 artifacts (planning starts after pull stops)
- Skip harness **AskQuestion** when `next_step` is `ask_user`
- Recommend grill when `next_step` is `diagnose`

## Next phase

Phase 2 — Plan: [`phase-2-plan.md`](phase-2-plan.md) (`plan.md`, sign-off, Functional checks). Later phases: [`phase-3-implement.md`](phase-3-implement.md) → [`phase-4-functional-test.md`](phase-4-functional-test.md) → [`phase-5-deliver.md`](phase-5-deliver.md).

See **bluesurf-ticket** skill (Pull section) and `docs/cli-spec.md`.