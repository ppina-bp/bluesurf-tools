# Phase 5 — Deliver (agentic SDLC)

Phase 5 **delivers** the implementation branch for human review: acceptance comment on Surf (per config), a PR package ready to open, then **push + PR on remote** when the human grants permission.

**Deliver complete** for the agentic build loop means:

- Phase 4 acceptance has passed (same ticket chat),
- Surf comment handled per **`ticket.comment.on_handoff`** (`ask` \| `publish` \| `skip`),
- **Pull request exists on the remote** targeting the **AGENTS.md** PR base branch.

Deliver is **not** merge, **not** board move/tag, and **not** `bluesurf ticket <CODE> done` unless the human later triggers **Complete** and every **Ticket done** gate is true.

**Prerequisites:** [phase-4-functional-test.md](phase-4-functional-test.md) exit — acceptance passed.

**Orchestration:** **bluesurf-ticket** continues **in the same turn** after Phase 4. Do not end the turn at Phase 4 only.

## Entry (same turn as Phase 4)

When Phase 4 checklist is satisfied:

1. **Do not end the turn.** Start Phase 5 deliver immediately after **Phase 4 complete / acceptance passed**.
2. Branch policy comes from **AGENTS.md** **Environments & branches** + **plan.md**; Phase 3 commits on that feature branch.

## Step order

1. **Conditional full Verify** — Re-run the full **AGENTS.md** **Verify** table when commits changed after Phase 4 exit, or when a **Ticket done** row requires pre-handoff verify. Otherwise skip (Phase 3 already ran full Verify before Phase 3 complete).
2. **Surf comment** — Read `bluesurf config get ticket.comment.on_handoff` (default `ask`). Use latest `validation/run-NNN/surf-comment-draft.md` from `latest-run.txt`.
   - **`skip`** — Do not publish; leave draft + `comment-preview.txt`.
   - **`publish`** — **Preview** if draft changed since Phase 4; then **`bluesurf ticket <CODE> comment … --yes`** with `--body-file` and `--attach-validation-dir` (still preview first when draft changed).
   - **`ask`** — Harness **Publish** / **Skip** / **Revise draft** (default **Publish**). On **Revise**, edit draft and re-preview; then publish or skip per choice.
   See **bluesurf-comment** and [spike-comment-attach.md](spike-comment-attach.md).
3. **PR package** — Prepare title and body before any push:
   - **Title (global convention):** `{CODE} - {type}({scope}): {summary}`
     - Example: `PYC-001 - feat(login): implement sso login`
     - **type** — infer from slice commit subjects (conventional type); harness if multiple types compete.
     - **scope** — primary app/package from **plan.md** **Touch map** / **Monorepo**; harness if ambiguous.
     - **summary** — short outcome phrase (plan headline or PR-worthy one-liner).
   - **Body** — **pr** skill: summary, **Requirement** IDs from `plan.md`, **Coverage matrix** from latest `validation/run-NNN/report.md`, paths to `validation/` + `latest-run.txt`, pointer to `implementation-log.md`.
4. **Push gate** — **Push** only when the human explicitly asks (**commit and push** = push permission for this ticket). Commit any uncommitted fixes with `({CODE})` on the subject first. If not permitted yet, end deliver **paused**: local branch + PR package ready; harness once — e.g. “Push branch and open PR?” (**Yes** / **Not yet**).
5. **Open or update PR** — After push, create or update the PR to the **Agent git rules** PR target branch (`gh pr create` / `gh pr edit`). **Keep vertical-slice commits** unless the human asked to squash at deliver.
6. **Do not merge** unless **Agent git rules** and the human allow it.

**Chat exit:** **Phase 5 deliver complete** when a PR exists on the remote (and comment policy satisfied). Not ticket finished.

## Hard gates vs AGENTS.md

| Check | Where |
| --- | --- |
| Phase 4 passed | **functional-test** skill (hard) |
| PR on remote at deliver exit | **bluesurf-ticket** Phase 5 (hard) |
| PR merged, CI, move, tag, human phrase | **AGENTS.md** **Ticket done** rows only |
| Lint/typecheck/build/test cadence | **AGENTS.md** **Verify** (+ Phase 3 fast table) |
| Delete workstore folder | Config **`ticket.done.delete_folder`** after **`bluesurf ticket <CODE> done`** |

Optional board operations (**bluesurf-move**, **bluesurf-tag**) belong in **Ticket done** rows when your process requires them — preview + harness per those skills; never inside `bluesurf ticket <CODE> done`.

## After Phase 5 — Complete (`ticket <CODE> done`)

`bluesurf ticket <CODE> done` runs only when:

- Phase 4 acceptance has passed,
- Phase 5 deliver has finished (PR on remote),
- Every gate in implementation repo **AGENTS.md** **Ticket done** is true (no `FILL` cells),

typically when the human asks to **mark the ticket done** (not automatically at deliver exit).

See **bluesurf-ticket** (Complete section).