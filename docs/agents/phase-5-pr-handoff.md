# Phase 5 — PR handoff (agentic SDLC)

Phase 5 publishes the implementation branch for human review: **push when asked**, open or update a **pull request** to the **AGENTS.md** PR target branch, using the **pr** skill for title and body (plan summary, requirement IDs, slice overview, links to `validation/` artifacts).

**Handoff done** for the agentic build loop means Phase 5 PR exists on the remote (not merge, unless **Ticket done** explicitly includes merge).

**Prerequisites:** [phase-4-functional-test.md](phase-4-functional-test.md) exit — acceptance passed.

## Steps

1. **Push** only when the human explicitly asks. On Surf tickets, **“commit and push”** is push permission for that ticket; commit any uncommitted fixes with `({CODE})` on the subject first.
2. Use **pr** skill: base branch from **AGENTS.md**; body references `plan.md`, **implementation-log.md**, and `validation/report.md`.
3. **Keep vertical-slice commits** in the PR unless the human asked to squash at Phase 5.
4. Do not merge unless **Agent git rules** and the human allow it.

## After Phase 5 — ticket-done

`bluesurf ticket-done` runs only when:

- Phase 4 acceptance has passed, and
- Phase 5 PR exists (per team convention in chat or **Ticket done** table), and
- Every gate in implementation repo **AGENTS.md** **Ticket done** is true (no `FILL` cells).

Functional-test passing alone is **not** sufficient if the table requires PR merge or a human phrase.

See **bluesurf-ticket** (Complete section).