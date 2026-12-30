# Phase 2 — Diagnose lane (Bug / Issue / Bugs Detected)

Sub-path of Phase 2 before `plan.md`. **No ticket type skips this ladder:** filed bugs, issues, and **Bugs Detected** regressions all use the same steps.

**Prereq:** Phase 1 complete — [`phase-1-pull.md`](phase-1-pull.md). **`pull.json`** must show `diagnose_lane: true` and **`next_step: ask_diagnose`**.

**Reference map:** [`diagnose-lane-map.md`](diagnose-lane-map.md).

## Ladder (order is fixed)

| Step | Harness / work | Artifact |
| --- | --- | --- |
| 0 | AGENTS.md preflight (no `FILL`) | — |
| 1 | **Ask:** start diagnose lane (env + reproduction)? | `diagnose-outcome.json` |
| 2a | If **No** → **Ask:** grill vs implement → Phase 2 plan path | `declined: true` in outcome |
| 2b | If **Yes** → collect env/URL/stack; repro possible? | `diagnose-context.md` |
| 3 | **diagnosing-bugs** when repro is possible; else document skip in investigation | `investigation.md` |
| 4 | Chat read-back (observed, cause, grill vs implement hint) | — |
| 5 | **Ask:** grill vs implement | — |
| 6 | Grill → grilling → `plan.md`, or implement → `plan.md` + sign-off | `plan.md` |

There is **no** “Bugs Detected → straight to plan” branch.

## diagnose-outcome.json

Written immediately after step 1 (schema_version `1`):

```json
{ "schema_version": 1, "declined": false }
```

When the human declines the diagnose lane at step 1:

```json
{ "schema_version": 1, "declined": true }
```

Path: `{workstore}/Tickets/{CODE}/diagnose-outcome.json`.

`bluesurf ticket <CODE> check implement` skips diagnose artifacts when `declined` is true; otherwise requires `diagnose-context.md` and `investigation.md` in addition to `plan.md`.

## Guides and templates

| `bluesurf guide …` | File |
| --- | --- |
| `diagnose-context` | `templates/diagnose-context.md.template` |
| `investigation` | `templates/investigation.md.template` |
| `plan` / `plan-template` | Phase 2 exit — [`phase-2-plan.md`](phase-2-plan.md) |

## CLI

```bash
bluesurf ticket <CODE> paths --json          # diagnose_*_path + exists flags
bluesurf ticket <CODE> status --json       # next_action: ask_diagnose | diagnose | plan | …
bluesurf ticket <CODE> check implement --json
```

## Re-pull

When `pull.json` **`warnings`** includes **`investigation_stale`**, revise `diagnose-context.md` and `investigation.md` after `detail.md` changes (same spirit as `plan_stale`).

## Repo edits

Allowed before `plan.md`: temporary **diagnosing-bugs** instrumentation (`[DEBUG-…]`). No product fix commits until plan sign-off.

## Agent must not

- Skip step 1 harness on diagnose-lane tickets
- Skip step 5 grill vs implement after a completed investigation
- Start Phase 3 without `check implement` passing (includes diagnose artifacts when not declined)