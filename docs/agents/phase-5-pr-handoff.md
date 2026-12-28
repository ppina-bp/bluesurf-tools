# Phase 5 — PR handoff (agentic SDLC)

Phase 5 publishes the implementation branch for human review: **push when asked**, open or update a **pull request** to the **AGENTS.md** PR target branch, using the **pr** skill for title and body (plan summary, requirement IDs, slice overview, **Coverage matrix** from latest `validation/run-NNN/report.md`).

**Handoff done** for the agentic build loop means Phase 5 PR exists on the remote (not merge, unless **Ticket done** explicitly includes merge).

**Prerequisites:** [phase-4-functional-test.md](phase-4-functional-test.md) exit — acceptance passed.

## Steps

1. **Push** only when the human explicitly asks. On Surf tickets, **“commit and push”** is push permission for that ticket; commit any uncommitted fixes with `({CODE})` on the subject first.
2. Use **pr** skill: base branch from **AGENTS.md**; body includes:
   - Summary + **Requirement** IDs from `plan.md`
   - Link or path to `{workstore}/Tickets/{CODE}/validation/` and `latest-run.txt`
   - Paste the **Coverage matrix** table from the latest `report.md`
   - Pointer to `implementation-log.md`
3. **Surf comment (publish):** read `validation/run-NNN/surf-comment-draft.md`. **Preview** is already in `comment-preview.txt` from Phase 4; re-preview if draft changed. Harness confirm, then:
   ```bash
   bluesurf comment {CODE} --yes --body-file …/surf-comment-draft.md \
     --attach-validation-dir …/validation/run-NNN
   ```
   Uses YAML `attach_paths` and/or explicit `--attach`. See **bluesurf-comment** skill and [spike-comment-attach.md](spike-comment-attach.md).
4. **Keep vertical-slice commits** in the PR unless the human asked to squash at Phase 5.
5. Do not merge unless **Agent git rules** and the human allow it.

**Matt pr skill:** when writing the PR body, lift the **Coverage matrix** and acceptance summary from `report.md` per step 2.

## After Phase 5 — ticket-done

`bluesurf ticket-done` runs only when:

- Phase 4 acceptance has passed, and
- Phase 5 PR exists (per team convention in chat or **Ticket done** table), and
- Every gate in implementation repo **AGENTS.md** **Ticket done** is true (no `FILL` cells).

Functional-test passing alone is **not** sufficient if the table requires PR merge or a human phrase.

See **bluesurf-ticket** (Complete section).