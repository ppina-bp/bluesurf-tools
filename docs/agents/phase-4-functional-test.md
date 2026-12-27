# Phase 4 — Functional-test (agentic SDLC)

Phase 4 is Surf **acceptance**: run **Functional checks** from `plan.md`, write artifacts under `{workstore}/Tickets/{CODE}/validation/`, and exit with **Phase 4 complete / acceptance passed**.

That is **still not** PR handoff (Phase 5) or `bluesurf ticket-done`.

**Ground truth skill:** **functional-test** (immutable Matt layer untouched).

**Prerequisites:** [phase-3-implement.md](phase-3-implement.md) exit — **Phase 3 complete**, including full **Verify** and code-review with no BLOCKER/HIGH.

## Entry (same turn as Phase 3)

When Phase 3 checklist is satisfied:

1. **Do not end the turn.** Start **functional-test** immediately.
2. Human must have dev running when checks include `[browser]`; fail fast on health check per **AGENTS.md**.
3. If anything changed after Phase 3’s last full Verify, re-run **Verify** before acceptance steps.

Follow **functional-test** skill steps 1–10 (smoke matrix, harness runner question, browser/Playwright, `report.md`, `manual-reproduction.md`, screenshots).

## Phase 4 exit

- All applicable **Functional checks** pass.
- `validation/report.md`, `manual-reproduction.md`, and screenshots for the latest run exist.
- Chat: **“Phase 4 complete / acceptance passed”** — then proceed to Phase 5 when the human is ready for PR handoff (**bluesurf-ticket** Work ticket step 4).

## Failure loop

On fail:

1. Update `validation/report.md`; summarize in chat.
2. Re-enter [phase-3-implement.md](phase-3-implement.md) (**implement** + **tdd**, per-slice commits, Verify, end **code-review**).
3. Re-run Phase 4 from **functional-test** step 1.

Stop after **3** full Phase 3→4 cycles; ask the human how to proceed.

## Agent must not (Phase 4)

- Call ticket finished or handoff done
- Run `bluesurf ticket-done` (Phase 5 PR + **Ticket done** gates first)
- Push or open PR unless Phase 5 and human permission apply

See **functional-test** skill and **bluesurf-ticket**.