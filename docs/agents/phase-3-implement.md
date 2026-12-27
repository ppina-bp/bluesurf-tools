# Phase 3 — Implement (agentic SDLC)

Phase 3 builds the ticket in the **implementation repo**: vertical slices with **tdd**, local **Verify** (lint, format, typecheck, tests), **per-slice commits** with `({CODE})`, one end-of-phase **code-review**, then a **mandatory same-turn** handoff to Phase 4 (**functional-test**).

Phase 3 **complete** is **not** ticket finished, **not** PR handoff, and **not** acceptance passed. Those are Phase 4 and Phase 5.

**Ground truth:** Matt **implement** / **tdd** / **code-review** (immutable); Surf sequencing in **bluesurf-ticket**, this doc, and **plan.md** from Phase 2.

**Prerequisites:** [phase-2-plan.md](phase-2-plan.md) exit (`plan.md` signed off, no AGENTS.md `FILL` blockers).

## Phase 3 start

1. Read `{workstore}/Tickets/{CODE}/plan.md` (**Requirements**, **Test seams**, **Touch map**, **Env deps**, **Approach**).
2. Create or append `{workstore}/Tickets/{CODE}/implementation-log.md` (timestamp optional).
3. If any **Functional check** is `[browser]`, remind the human: dev server must run before **Phase 4** (per implementation repo **AGENTS.md** **Functional testing**). A failed health check blocks Phase 4, not Phase 3 exit.
4. Work on a **feature branch** from **AGENTS.md**; cwd for commands = **Touch map** package(s) or **Monorepo** table.

## Matt `implement` vs Surf (commits)

The Matt **implement** skill says commit once when done. On Surf tickets, **this doc overrides**:

- **One git commit per tdd vertical slice** (red → green), not one commit at the end of Phase 3.
- **Subject:** conventional prefix + short summary + `({CODE})`, e.g. `feat(widget): validate email (PRY-123)`.
- **Body:** reference **plan.md** requirement IDs (e.g. `Req R1, R3`).
- After the end-of-phase **code-review**, commit any fixups the same way.
- **Squash** only when the human explicitly asks (typically at Phase 5). Keep slice history in the PR by default.

## tdd and seams

- Test only at seams listed in plan.md **Test seams**.
- New seams discovered during Phase 3: harness **AskQuestion** before writing tests.
- One vertical slice at a time (Matt **tdd** rules). Refactoring belongs in review, not mid-loop speculation.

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

## Re-pull / `plan_stale` during Phase 3

**Hard stop.** Do not continue slices on a stale plan.

1. Mini Phase 2: revise `plan.md` from refreshed `detail.md`.
2. Harness sign-off: “Plan ready for implement?” → **Yes**.
3. Resume Phase 3 from the next slice.

## Phase 3 exit checklist

All must be true before saying **Phase 3 complete** and starting Phase 4 in the **same turn**:

- [ ] Every in-scope **Requirement** in `plan.md` implemented (or explicitly deferred in chat + plan)
- [ ] **Test seams** covered by tests at agreed boundaries
- [ ] Fast Verify after each slice; **full** Verify table passed
- [ ] All slice commits on branch; subjects end with `({CODE})`; bodies cite requirement IDs
- [ ] **code-review** at merge-base vs PR target: no BLOCKER/HIGH
- [ ] **implementation-log.md** updated (slices, Verify, review)
- [ ] Chat: **“Phase 3 complete”** — then immediately read and run **functional-test** (do not end the turn)

## Agent must not (Phase 3)

- Say ticket finished, handoff done, or “ready to ship” (Phase 4 / 5 language only)
- Skip full Verify before exit
- Stop after code-review without starting Phase 4
- Open a PR or push (Phase 5; push only when human asks)
- Run `bluesurf ticket-done` (after Phase 5 + **Ticket done** gates)

## Failure re-entry (from Phase 4)

When **functional-test** fails, its failure loop re-enters Phase 3 (max **3** full Phase 3→4 cycles): new slices/commits, full Verify, end **code-review**, then Phase 4 again. See [phase-4-functional-test.md](phase-4-functional-test.md).

See **bluesurf-ticket** (Work ticket) and [`../design.md`](../design.md).