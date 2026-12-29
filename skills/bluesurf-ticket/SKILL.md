---
name: bluesurf-ticket
description: >-
  Pulls one Blue Surf (Surf) work item such as PRY-XXX into the workstore via
  bluesurf ticket (detail.md, pull.json, attachments), then Phase 2 plan.md
  before implement. Use for "surf/pull/grab PRY-XXX", /bluesurf-ticket, or work
  on a Surf ticket. Bugs Detected: diagnosing-bugs then plan.md, no grill.
  Else grill vs implement (harness). Phases 3–5: implement (slice commits),
  functional-test (same turn), Phase 5 deliver (same turn), then `bluesurf ticket <CODE> done` when AGENTS.md **Ticket done** gates pass.
  Commit/push only when the human asks.
---

**CLI:** `bluesurf` on PATH. Use `--cwd <implementation-repo>` when workstore comes from `.surf/project.toml`. Session lives under `~/.local/share/bluesurf/session/`.

**Repo:** `bluesurf repo doctor --cwd <implementation-repo> --json` before the first pull; `bluesurf repo paths --json` for workstore root.

**Ticket CLI (CODE first):** `bluesurf ticket <CODE> pull|read|paths|status|check|done|move|comment|tag` + `--cwd`. Paths: `ticket <CODE> paths --json`. Gates: `ticket <CODE> check implement|acceptance|deliver --json`. Rollup: `ticket <CODE> status --json`.

**Guides:** `bluesurf guide <ready|pull|plan|implement|acceptance|deliver|plan-template|manual>` — never Glob vault names or `phase-*-plan.md` under home.

**Reads:** `bluesurf ticket <CODE> read detail|plan|pull|implementation-log` (`pull --json` → manifest). After pull, `pull.json` → `paths`. **`handoff`** / **`status`** for `next_action`.

**Matt Pocock skills are immutable.** Do not edit `implement`, `tdd`, `code-review`, or other skills from [mattpocock/skills](https://github.com/mattpocock/skills). Surf-specific sequencing lives in this skill, phase docs, and **functional-test**.

**Expired session:** if a command fails with "session expired", sign in again yourself; don't just tell the user to. Run `bluesurf login` from the CLI (allow up to 6 minutes). It opens a Chromium window and exits by itself once the user is signed in; no Enter needed. Tell the user to finish SSO in that window. When it prints `Signed in`, retry the original command once. If login exits non-zero (window closed or timed out), stop and tell the user.

## Pull

1. Take the ticket key from the user (`PRY-XXX` — project code plus work item number).
2. `bluesurf ticket PRY-XXX pull --json` (add `--cwd` to the implementation repo when needed). Prefer `--json` so routing and `paths` are machine-readable.
3. Done when `pull.json` reports success (`paths.ticket_dir` / `note_path`).

Then **stop**. Use `pull.json` **`next_step`** (Bugs Detected tag always → `diagnose`, else from `ticket.after_pull`):

- **`diagnose`** — `## Comments` in `detail.md` is the regression scope. Follow **Phase 2** (diagnosing-bugs, then `plan.md`). Do not ask grill vs implement.
- **`grill`** — **Phase 2** grilling; do not start coding.
- **`implement`** — **Phase 2** plan + sign-off; do not start coding until Phase 2 exit.
- **`ask_user`** — harness question: grill vs implement (`AskQuestion` / `AskUserQuestion`; recommended: grill). Do not start coding.

If `warnings` includes `validation_dir_present`, acknowledge that re-pull left `validation/` in place. If `warnings` includes `plan_stale` or `pull.json` has `plan_stale: true`, revise `plan.md` after the refreshed `detail.md` and re-confirm sign-off before implement. Do not start coding in Phase 1.

## Phase 2 — Plan

Run `bluesurf guide plan` (and `bluesurf guide plan-template` for the template). Write `{workstore}/Tickets/{code}/plan.md` from the template (agent-written).

**Start:** Read implementation repo **AGENTS.md** first; if **Verify**, **Functional testing**, **Flaky tests**, or **Ticket done** has `FILL`, hard-block before grilling or diagnosing (same block before Phase 3).

**Grilling:** Keep grilling skill **content** (frontier, recommendations). Put **decisions** through the harness each round (`AskQuestion` / `AskUserQuestion`), not plain-chat polls. When the frontier is empty and the user confirms shared understanding, write `plan.md` — that confirmation is sign-off (no extra harness unless Security checklist items are checked).

**Harness sign-off** (`next_step: diagnose` or `implement`, or user chose implement): after `plan.md`, **AskQuestion**: “Plan ready for implement?” **Yes** / **Revise** — block Phase 3 until **Yes** (again after `plan_stale` re-pull).

**Bugs Detected (`diagnose`):** diagnosing-bugs may add temporary tagged debug instrumentation before `plan.md` exists; no product fix until `plan.md` + harness sign-off. **Repro** must match **Functional check #1**. Tag checks `[smoke]` / `[browser]` / `[HITL]`.

**Exit:** Sign-off satisfied, preflight clear, no ignored `plan_stale`; post a **3-bullet read-back** in chat (scope, approach, verify) plus path to `plan.md`. Then **Work ticket** below.

## Work ticket (grill or Bugs Detected)

When implementing a pulled ticket in the **implementation repo**:

**Phase 3–5 continuity:** Do not end a turn after an implement summary, code-review, or “next: Phase 4” without actually starting the next phase. After **surf-phase3-gate** PASS, run **functional-test** in the **same turn**. Only stop when blocked (e.g. local stack down, auth capture, harness gate) and name the blocker. Do not ask the human whether to branch, commit, or run Phase 4 — branch at Phase 3 start per **phase-3-implement.md**; commit slices per Surf rules; Phase 4 is mandatory after gate PASS.

1. **Plan** — `plan.md` from Phase 2; Phase 4 reads **Functional checks**; Phase 3 reads **Requirements**, **Test seams**, **Touch map**, **Env deps**, **Review baseline** (**Feature branch** + PR target).
2. **Phase 3 — implement** — Follow `docs/agents/phase-3-implement.md` and **surf-phase3-orchestration** (feature branch first, then Task prompts + `implementation-log.md` template). Run Matt **implement** (drives **tdd** and end **code-review**). Surf overrides: **one commit per vertical slice** with subject ending `({code})` and body citing plan **Requirement** IDs. On **Cursor**: **`surf-phase3-verify`** / **`surf-phase3-gate`** per orchestration skill; else **phase-3-manual.md**. Say **Phase 3 complete** in chat — not ticket finished or handoff done.
3. **Phase 4 — functional-test** — **Same conversation, same turn** after Phase 3 gate passes. Read and follow **functional-test** immediately. No turn that ends with only implement/review summary. Harness runner question inside **functional-test**. Artifacts in `{workstore}/Tickets/{code}/validation/run-NNN/` + `latest-run.txt`; draft comment preview only (no `--yes`). Say **Phase 4 complete / acceptance passed** when done — **then continue Phase 5 in this turn** (do not stop).
4. **Phase 5 — Deliver** — Immediately after Phase 4, follow `docs/agents/phase-5-deliver.md`: conditional full **Verify** → Surf comment per `bluesurf config get ticket.comment.on_handoff` (`ask` \| `publish` \| `skip`) → PR title `{CODE} - {type}({scope}): {summary}` + **pr** skill body (**Coverage matrix** from latest report) → push only when asked (**commit and push** = push permission) → PR **must** exist on remote before deliver exit. Say **Phase 5 deliver complete** when done — not ticket finished.
5. **Complete** — `bluesurf ticket <CODE> done` only when **Phase 4** passed, **Phase 5 deliver** finished (PR on remote), and every **AGENTS.md** **Ticket done** gate is true. **Not** automatic at deliver exit.

On Phase 4 fail: **functional-test** failure loop (max 3 cycles) → re-enter Phase 3.

Do not delete the workstore folder until **Ticket done** gates pass and `bluesurf ticket <CODE> done` succeeds (config may delete folder).

**One chat for this ticket:** Phase 1 pull → Phase 2 plan → Phase 3 → Phase 4 → Phase 5 deliver (same turn after Phase 4) → **Complete** when human asks and gates allow. Do not start a new chat after Phase 3 code-review; Phase 4 and Phase 5 deliver continue in that turn until push is blocked or deliver finishes.

## Complete

**Complete** runs `bluesurf ticket <CODE> done` when **AGENTS.md** **Ticket done** gates are true. Whether the workstore folder is deleted is config (`ticket.done.delete_folder`); check with `bluesurf config get ticket.done.delete_folder` when unclear.

When the human asks to mark the ticket done, or says **commit and push**:

1. Take the ticket key (the one just pulled, or the one they name).
2. If they said commit and push: commit any uncommitted fixes with `({code})` on the subject, then push the implementation repo branch. That phrase is push permission for this ticket. It does not by itself run `bluesurf ticket <CODE> done`.
3. If **Phase 4** has not passed, run **functional-test** before **Complete**.
4. If **Phase 5 deliver** is not finished (no PR on remote), complete deliver before **Complete**.
5. Read **Ticket done** in the implementation repo **AGENTS.md**. If the file, the section, or any cell is still `FILL`, stop and ask the human to fill it from `bluesurf-tools/templates/AGENTS.md.template`. Leave the workstore folder in place.
6. When Phase 4 has passed, Phase 5 satisfied when required, and every gate in that section is true: `bluesurf ticket PRY-XXX done` (with `--cwd` when needed).
7. Done when `bluesurf ticket <CODE> done` exits 0. If `delete_folder` is true, `Tickets/PRY-XXX/` should be gone. If a gate is still false, name that gate and leave the workstore folder in place.