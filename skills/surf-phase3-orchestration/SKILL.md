---
name: surf-phase3-orchestration
description: >-
  Surf Phase 3 orchestration on bluesurf-ticket Work ticket step 2: implementation-log,
  Task prompts for surf-phase3-verify (fast/full) and surf-phase3-gate, and order
  verify before code-review before gate before functional-test. Use when implementing
  a pulled Surf ticket in Cursor; on other harnesses use phase-3-manual.md instead.
---

Matt **implement** / **tdd** / **code-review** stay authoritative for building and reviewing code. This skill only sequences **Surf Phase 3** artifacts and **Cursor Task** prompts.

Ground truth: `bluesurf-tools/docs/agents/phase-3-implement.md`. Non-Cursor: `docs/agents/phase-3-manual.md`.

## Phase 3 start

1. **Feature branch** — complete **phase-3-implement.md** Phase 3 start **step 2** (checkout/create; hard block if the current branch is wrong or names another ticket) **before** any slice work or `implementation-log.md`.
2. Initialize `{workstore}/Tickets/{CODE}/implementation-log.md` from `bluesurf-tools/templates/implementation-log.md.template` (fill YAML `implementation_repo`, `workstore`, `pr_target_branch`).
3. Write `{implementation_repo}/.cursor/bluesurf-phase3-active` with the ticket code (one line). **Delete this file** after **`surf-phase3-gate`** PASS (Cursor stop hook blocks premature end-turn).
4. Follow **bluesurf-ticket** and **phase-3-implement.md** for slices and commits.

## Order (Cursor)

| Step | Action |
| --- | --- |
| Per slice | **tdd** → commit `({CODE})` → optional Task **surf-phase3-verify** `fast` → append to log |
| All slices done | Task **surf-phase3-verify** `full` → must **PASS** → append to log |
| | Matt **code-review** (merge-base vs PR target) → paste review gate block in log |
| | Task **surf-phase3-gate** → must **PASS** → append to log → **delete** `.cursor/bluesurf-phase3-active` |
| | Chat **Phase 3 complete** → **functional-test** same turn |

Do not run **full** code-review before **full** verify **PASS**. Do not start **functional-test** before **gate** **PASS**.

---

## Task prompt — `surf-phase3-verify` (copy and fill)

```
ticket_code: {{CODE}}
implementation_repo: {{ABS_IMPL_REPO}}
workstore: {{ABS_WORKSTORE}}
mode: fast | full
changed_paths: (fast only — optional, comma-separated paths)
```

**description (UI):** `Phase 3 verify {{CODE}} fast|full`

---

## Task prompt — `surf-phase3-gate` (copy and fill)

Paste the entire **Verify (full)** section from implementation-log as `verify_report`.

```
ticket_code: {{CODE}}
implementation_repo: {{ABS_IMPL_REPO}}
workstore: {{ABS_WORKSTORE}}
pr_target_branch: {{PR_TARGET}}

verify_report:
<paste ## Phase 3 verify — PASS full report>

review_gate_attestation:
fixed_point: merge-base origin/{{PR_TARGET}}
BLOCKER: 0
HIGH: 0
NIT: {{n}}
```

**description (UI):** `Phase 3 gate {{CODE}}`

---

## Review gate block (after code-review)

Paste into implementation-log **Code review** section:

```text
fixed_point: merge-base origin/{{PR_TARGET}}
BLOCKER: 0
HIGH: 0
NIT: 0
```

Adjust counts to match the review; gate **fails** if BLOCKER or HIGH > 0.

---

## After failure loop (Phase 4)

Increment `phase3_phase4_cycle` in log YAML (max 3). Re-run from slices or **full** verify as needed per **functional-test** failure loop.