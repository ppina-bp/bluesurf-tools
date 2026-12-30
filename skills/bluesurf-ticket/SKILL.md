---
name: bluesurf-ticket
description: >-
  Pulls one Blue Surf (Surf) work item such as PRY-XXX into the workstore via
  bluesurf ticket (detail.md, pull.json, attachments), then Phase 2 plan.md
  before implement. Diagnose lane (Bugs Detected tag or Bug/Issue type): harness
  ask diagnose, diagnose-outcome.json, diagnose-context, diagnosing-bugs,
  investigation, then harness grill vs implement. Else grill vs implement (harness).
  Phases 3–5 unchanged. Map: bluesurf guide diagnose-lane-map. Commit/push only when asked.
---

**CLI:** `bluesurf` on PATH. Use `--cwd <implementation-repo>` when workstore comes from `.surf/project.toml`. Session lives under `~/.local/share/bluesurf/session/`.

**Repo:** `bluesurf repo doctor --cwd <implementation-repo> --json` before the first pull; `bluesurf repo paths --json` for workstore root.

**Ticket CLI (CODE first):** `bluesurf ticket <CODE> pull|read|paths|status|check|done|move|comment|tag` + `--cwd`. Paths: `ticket <CODE> paths --json`. Gates: `ticket <CODE> check implement|acceptance|deliver --json`. Rollup: `ticket <CODE> status --json`.

**Guides:** `bluesurf guide <ready|pull|plan|phase-2-diagnose|diagnose-lane-map|diagnose-context|investigation|plan-template|implement|acceptance|deliver|manual>` — never Glob vault names or `phase-*-plan.md` under home.

**Reads:** `bluesurf ticket <CODE> read detail|plan|pull|implementation-log` (`pull --json` → manifest). After pull, `pull.json` → `paths`. **`handoff`** / **`status`** for `next_action`.

**Matt Pocock skills are immutable.** Do not edit `implement`, `tdd`, `code-review`, or other skills from [mattpocock/skills](https://github.com/mattpocock/skills). Surf-specific sequencing lives in this skill, phase docs, and **functional-test**.

**Expired session:** if a command fails with "session expired", sign in again yourself; don't just tell the user to. Run `bluesurf login` from the CLI (allow up to 6 minutes). It opens a Chromium window and exits by itself once the user is signed in; no Enter needed. Tell the user to finish SSO in that window. When it prints `Signed in`, retry the original command once. If login exits non-zero (window closed or timed out), stop and tell the user.

## Pull

1. Take the ticket key from the user (`PRY-XXX` — project code plus work item number).
2. `bluesurf ticket PRY-XXX pull --json` (add `--cwd` to the implementation repo when needed). Prefer `--json` so routing and `paths` are machine-readable.
3. Done when `pull.json` reports success (`paths.ticket_dir` / `note_path`).

Then **stop**. Use `pull.json` **`next_step`**:

| `next_step` | Meaning |
| --- | --- |
| **`ask_diagnose`** | `diagnose_lane: true` (**Bugs Detected** or type in `ticket.diagnose_types`). Follow **Diagnose lane** below — no shortcut for regressions. |
| **`grill`** | Phase 2 grilling only. |
| **`implement`** | Phase 2 plan + sign-off. |
| **`ask_user`** | Harness: grill vs implement. |

If `warnings` includes `validation_dir_present`, acknowledge re-pull left `validation/` in place. If `plan_stale` or `investigation_stale`, revise affected workstore files before implement. Do not start coding in Phase 1.

## Diagnose lane (`diagnose_lane` / `ask_diagnose`)

Full ladder: **`bluesurf guide phase-2-diagnose`** · index: **`bluesurf guide diagnose-lane-map`**.

**Input:** `detail.md` (**## Description**, **## Comments** when present), attachments.

**Order (hard block):**

1. **AGENTS.md** preflight.
2. **Harness:** Start diagnose lane (env + reproduction)? Write **`diagnose-outcome.json`** (`schema_version`: 1, `declined`: true|false).
3. **If declined** → harness **grill vs implement** → `plan.md` path (no diagnose-context / investigation required for `check implement`).
4. **If accepted** → **`diagnose-context.md`** (`bluesurf guide diagnose-context`) including repro-possible question and env/URL/stack.
5. **diagnosing-bugs** when repro is possible; **`investigation.md`** (`bluesurf guide investigation`); optional `validation/run-000-investigation/`.
6. **Chat read-back** (observed, likely cause, grill vs implement hint).
7. **Harness: grill vs implement** — required even for **Bugs Detected** tickets.
8. **plan.md** — grill path or implement path + harness sign-off when implement.

Before Phase 3: `bluesurf ticket <CODE> check implement --json` must pass (enforces diagnose artifacts when lane accepted).

## Phase 2 — Plan

Run `bluesurf guide plan` (and `bluesurf guide plan-template`). Write `{workstore}/Tickets/{code}/plan.md` from the template.

**Start:** Read implementation repo **AGENTS.md** first; FILL cells hard-block before grilling or diagnosing.

**Grilling:** Harness per round; shared understanding → `plan.md` sign-off (unless Security boxes need confirm).

**Harness sign-off** after implement choice or skipped grill: “Plan ready for implement?” **Yes** / **Revise**.

**Diagnose lane:** temp `[DEBUG-…]` only until `plan.md` + sign-off. **Repro** ↔ **Functional check #1** when lane was accepted.

**Exit:** Sign-off, preflight, no ignored stale warnings; 3-bullet read-back + `plan.md` path. Then **Work ticket**.

## Work ticket

**Phase 3–5 continuity:** After **surf-phase3-gate** PASS, run **functional-test** same turn. Phase 4 → Phase 5 deliver same turn unless blocked.

1. **Plan** — `plan.md`; Phase 4 **Functional checks**; Phase 3 **Requirements**, **Touch map**, etc.
2. **Phase 3 — implement** — `phase-3-implement.md`, slice commits `({code})`, **Phase 3 complete** (not ticket finished).
3. **Phase 4 — functional-test** — same turn after gate PASS.
4. **Phase 5 — Deliver** — `phase-5-deliver.md`; push only when asked.
5. **Complete** — `bluesurf ticket <CODE> done` when AGENTS.md **Ticket done** gates pass.

**One chat per ticket** through Phase 5 deliver unless push blocked.

## Complete

When asked: commit/push if requested; **functional-test** if Phase 4 not passed; deliver if no PR; **`bluesurf ticket PRY-XXX done`** when all **Ticket done** gates true.