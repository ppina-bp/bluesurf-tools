# Phase 3 — Implement (agentic SDLC)

Phase 3 builds the ticket in the **implementation repo**: vertical slices with **tdd**, local **Verify** (lint, format, typecheck, tests), **per-slice commits** with `({CODE})`, one end-of-phase **code-review**, then a **mandatory same-turn** handoff to Phase 4 (**functional-test**).

Phase 3 **complete** is **not** ticket finished, **not** PR handoff, and **not** acceptance passed. Those are Phase 4 and Phase 5.

**Ground truth:** Matt **implement** / **tdd** / **code-review** (immutable); Surf sequencing in **bluesurf-ticket**, **surf-phase3-orchestration** skill (Cursor Task prompts), this doc, and **plan.md** from Phase 2. Non-Cursor: [phase-3-manual.md](phase-3-manual.md).

**Prerequisites:** [phase-2-plan.md](phase-2-plan.md) exit (`plan.md` signed off, no AGENTS.md `FILL` blockers).

## Phase 3 start

1. Read the plan: `bluesurf ticket <CODE> read plan --cwd <implementation-repo>` (or `bluesurf ticket <CODE> paths --json`).
2. **Feature branch** (before any product edit, test commit, or slice commit in the implementation repo):
   - Read **Review baseline** in `plan.md`: **PR target branch** and **Feature branch** (Phase 2 must record both; naming follows **AGENTS.md** **Environments & branches**, typically `feat/{CODE}-<short-slug>`).
   - In `implementation_repo`, run `git branch --show-current`.
   - **Hard block** if the current branch name contains a **different** work-item id (e.g. `SIC-4489` while ticket is `SIC-4775`). Treat any token matching `[A-Z][A-Z0-9]*-\d+` that is not `{CODE}` as another ticket.
   - **Hard block** if the current branch does not contain `{CODE}` — do not implement this ticket on `main`, `dev`, or a branch for another ticket.
   - If not on the planned feature branch: stash or commit only with human approval if WIP is unrelated; then `git fetch origin <PR target>`, `git checkout <PR target>`, `git pull` (or fast-forward per team habit), `git checkout -b <Feature branch>` (or `git checkout <Feature branch>` if it already exists locally). If **Feature branch** was missing from `plan.md`, derive a name, add it under **Review baseline**, then branch.
   - All Phase 3 commits stay on that feature branch through Phase 5 deliver.
3. Create `{workstore}/Tickets/{CODE}/implementation-log.md` from `bluesurf-tools/templates/implementation-log.md.template` (fill YAML); append each slice, verify, review, and gate report.
4. If any **Functional check** is `[browser]`, remind the human: dev server must run before **Phase 4** (per implementation repo **AGENTS.md** **Functional testing**). A failed health check blocks Phase 4, not Phase 3 exit.
5. cwd for commands = **Touch map** package(s) or **Monorepo** table.

## Matt `implement` vs Surf (commits)

The Matt **implement** skill says commit once when done. On Surf tickets, **this doc overrides**:

- **One git commit per tdd vertical slice** (red → green), not one commit at the end of Phase 3.
- **Subject:** conventional prefix + short summary + `({CODE})`, e.g. `feat(widget): validate email (PRY-123)`.
- **Body:** reference **plan.md** requirement IDs (e.g. `Req R1, R3`).
- After the end-of-phase **code-review**, commit any fixups the same way.
- **Squash** only when the human explicitly asks (typically at Phase 5). Keep slice history in the PR by default.

## tdd and seams

- Test only at seams listed in plan.md **Test seams** (**Covers Req** column ties unit/integration work to **R#**).
- New seams discovered during Phase 3: harness **AskQuestion** before writing tests.
- One vertical slice at a time (Matt **tdd** rules). Refactoring belongs in review, not mid-loop speculation.

**Optional pattern (not required v1):** OpenAPI/consumer **contract tests** for API-heavy tickets — document in plan **Env deps** if adopted; acceptance remains Phase 4 **Functional checks**.

## Verify cadence

From implementation repo **AGENTS.md** **Verify (CI and local gates)** and plan.md **Verify** copy:

| When | What |
| --- | --- |
| After each vertical slice | Fast subset (e.g. lint + typecheck + tests for touched packages) |
| Before Phase 3 exit | **Full** Verify table from **Monorepo** app/package path |

Log each full Verify run in **implementation-log.md**.

**CI-only or unrunnable rows:** plan.md **Env deps** must say so. Before Phase 3 exit, harness: human **attests** CI will cover it, or block until the check is runnable locally.

## Code-review (once at Phase 3 end)

1. **Fixed point:** `git merge-base HEAD <PR-target>` where `<PR-target>` is **AGENTS.md** PR target branch (e.g. `dev`). Diff matches the future Phase 5 PR scope.
2. Run Matt **code-review** against that fixed point.
3. **Severity** (repo convention — include in Standards sub-agent brief): label each finding **BLOCKER**, **HIGH**, or **NIT**.
4. Phase 3 exit requires **zero BLOCKER and zero HIGH**. Fix and re-review until clear; **NIT** may remain.
5. **Spec** sub-agent must use `{workstore}/Tickets/{CODE}/plan.md` (numbered **Requirements**) as the spec source.

Append review outcome to **implementation-log.md**.

## Phase 3 verify subagent (Cursor)

Run **`surf-phase3-verify`** to execute **AGENTS.md** Verify commands ([Cursor custom subagents](https://cursor.com/docs/subagents)).

**Install:** `bluesurf setup --cursor` / `bluesurf upgrade` symlinks `cursor-agents/*.md` → `~/.cursor/agents/`.

| When | Task `mode` |
| --- | --- |
| After each vertical-slice commit (optional but recommended) | `fast` — include `changed_paths` when known |
| Once all slices done, **before** end-of-phase **code-review** | `full` — every runnable **Verify** row |

**Prompt fields:** `ticket_code`, `implementation_repo`, `workstore`, `mode`.

**Pass:** Report `## Phase 3 verify — PASS`. Append to **implementation-log.md**.  
**Fail:** Fix, re-run verify; do not run **code-review** on a failed **full** verify.

Non-Cursor harnesses: follow [phase-3-manual.md](phase-3-manual.md) (same report markdown as the subagents).

## Phase 3 gate subagent (Cursor)

After **full** verify **PASS** and **code-review** clear (zero BLOCKER/HIGH), run read-only **`surf-phase3-gate`** — **same turn** as Phase 4.

**How:** Task `subagent_type: "surf-phase3-gate"` with:

- `ticket_code`, `implementation_repo`, `workstore`, `pr_target_branch`
- `verify_report` — paste full **`surf-phase3-verify`** (`mode: full`) output
- `review_gate_attestation` — `BLOCKER: 0 | HIGH: 0 | NIT: n`, merge-base used

**Pass:** `## Phase 3 gate — PASS`, no blockers; append gate table to **implementation-log.md**.  
**Fail:** Fix, re-run verify and/or review as needed; do not start **functional-test**.

The gate also audits **Traceability** (R# ↔ Functional checks), **Test seams** (**Covers Req**), **UI surface** vs `[browser]` checks, and **Functional checks** observability — see `bluesurf-tools/cursor-agents/surf-phase3-gate.md`. Re-run `bluesurf setup --cursor` after pulling gate prompt changes.

## Re-pull / `plan_stale` during Phase 3

**Hard stop.** Do not continue slices on a stale plan.

1. Mini Phase 2: revise `plan.md` from refreshed `detail.md`.
2. Harness sign-off: “Plan ready for implement?” → **Yes**.
3. Resume Phase 3 from the next slice.

## Phase 3 exit checklist

All must be true before saying **Phase 3 complete** and starting Phase 4 in the **same turn**:

- [ ] Every in-scope **Requirement** in `plan.md` implemented (or explicitly deferred in chat + plan)
- [ ] **Test seams** covered by tests at agreed boundaries
- [ ] Fast Verify after each slice (`surf-phase3-verify` `fast` on Cursor, or parent); **full** verify passed (`surf-phase3-verify` `full` or manual)
- [ ] **Feature branch** checked out: name contains `{CODE}`; no other ticket id in the branch name; matches `plan.md` **Review baseline** **Feature branch**
- [ ] All slice commits on that branch; subjects end with `({CODE})`; bodies cite requirement IDs
- [ ] **code-review** at merge-base vs PR target: no BLOCKER/HIGH
- [ ] **implementation-log.md** updated (slices, Verify, review)
- [ ] **`surf-phase3-verify` `full`** PASS (Cursor Task) or manual Verify logged
- [ ] **`surf-phase3-gate`** PASS (Cursor Task) with `verify_report` pasted
- [ ] **UI surface:** `plan.md` **UI surface** satisfied — if `api_consumes_ui` is **yes**, every **Touched API → UI flow** row has a `[browser]` Functional check
- [ ] Chat: **“Phase 3 complete”** — then immediately read and run **functional-test** (do not end the turn)

## Agent must not (Phase 3)

- Say ticket finished, handoff done, or “ready to ship” (Phase 4 / 5 language only)
- Skip full Verify before exit
- Stop after code-review without starting Phase 4
- Implement or leave uncommitted work on another ticket’s branch, or on `main` / PR target without a `{CODE}` feature branch
- End the turn asking whether to run Phase 4 — run **functional-test** in the same turn after **surf-phase3-gate** PASS (only stop if blocked on stack, auth, or an explicit harness gate)
- Open a PR or push (Phase 5; push only when human asks)
- Run `bluesurf ticket <CODE> done` (after Phase 5 + **Ticket done** gates)

## Failure re-entry (from Phase 4)

When **functional-test** fails, its failure loop re-enters Phase 3 (max **3** full Phase 3→4 cycles): new slices/commits, full Verify, end **code-review**, then Phase 4 again. See [phase-4-functional-test.md](phase-4-functional-test.md).

## Enforcement (repo + harness)

| Layer | What |
| --- | --- |
| **PR template** | `.github/PULL_REQUEST_TEMPLATE.md` from `bluesurf repo init` — gate excerpt + implementation-log path |
| **CI** | `.github/workflows/surf-pr-gates.yml` runs `bluesurf pr-gates` on pull requests |
| **Cursor hooks** | `bluesurf setup --cursor` merges Phase 3 hooks into `~/.cursor/hooks.json`; `bluesurf repo init` installs project `.cursor/hooks/` |
| **Doctor** | `bluesurf repo doctor --cwd` warns when **Verify — fast** or **Flaky tests** still `FILL` |

Phase 3 marker: `{implementation_repo}/.cursor/bluesurf-phase3-active` (orchestration skill) until gate PASS.

See **bluesurf-ticket** (Work ticket), **surf-phase3-orchestration** skill, and [`../design.md`](../design.md).