# Phase 1 — Pull (agentic SDLC)

Phase 1 materializes one Surf work item in the **workstore** and forces an explicit **routing decision** before any implementation work. No code changes in the implementation repo.

## Prerequisites

**Phase 0 — Ready to pull:** [`phase-0-ready.md`](phase-0-ready.md). Run **`bluesurf repo doctor --cwd <repo> --json`** before the first pull in a repo.

Use **`--cwd <implementation-repo>`** on ticket commands when the shell is not at the repo root.

## Command

```bash
bluesurf ticket <CODE> pull [--cwd <implementation-repo>] [--json]
bluesurf ticket <CODE> read detail [--cwd <implementation-repo>]   # after pull — same bytes as detail.md
```

Success criteria:

- `{workstore}/Tickets/{CODE}/detail.md` exists
- `{workstore}/Tickets/{CODE}/pull.json` exists (same schema as `--json` stdout on success)

Resolve paths — do **not** Glob vault folders:

```bash
bluesurf repo paths --cwd <implementation-repo> --json
bluesurf ticket <CODE> paths --cwd <implementation-repo> --json
```

## pull.json (schema_version 1)

Written **last**, after `detail.md` and attachments, so attachment paths are final.

| Field | Meaning |
| --- | --- |
| `ok` | `true` on success |
| `code` | Work item key |
| `note_path` | Absolute path to `detail.md` |
| `manifest_path` | Absolute path to this file |
| `paths` | `implementation_repo`, `workstore_root`, `ticket_dir`, … |
| `next_step` | `ask_diagnose` \| `grill` \| `implement` \| `ask_user` |
| `work_item_type` | Surf `typeDisplayName` (e.g. Bug, Issue, User Story) |
| `diagnose_lane` | `true` when Phase 2 uses the unified bug path |
| `diagnose_reason` | `bugs_detected_tag` \| `work_item_type` \| omitted when false |
| `ticket.diagnose_types` | Types routed to `ask_diagnose` (default Bug, Issue) |
| `warnings` | e.g. `validation_dir_present`, `plan_stale`, `investigation_stale` |

## Stop and route

Read **`next_step`** from `pull.json` (or `bluesurf ticket <CODE> read pull`). **bluesurf-ticket** handles routing; do not start Phase 3 until Phase 2 exit.

Phase 2 — Plan: [`phase-2-plan.md`](phase-2-plan.md). Later: [`phase-3-implement.md`](phase-3-implement.md) → [`phase-4-functional-test.md`](phase-4-functional-test.md) → [`phase-5-deliver.md`](phase-5-deliver.md).