# Phase 4 — Functional-test (agentic SDLC)

Phase 4 is Surf **acceptance**: QA-shaped execution of **Functional checks** from `plan.md` (happy + negative), rich evidence under `{workstore}/Tickets/{CODE}/validation/run-NNN/`, and exit with **Phase 4 complete / acceptance passed**.

Phase 4 exit is **not** `bluesurf ticket <CODE> done`. **Phase 5 deliver** starts in the **same turn** immediately after Phase 4 (see [phase-5-deliver.md](phase-5-deliver.md)).

**Ground truth skill:** **functional-test** (immutable Matt layer untouched).

**Prerequisites:** [phase-3-implement.md](phase-3-implement.md) exit — **Phase 3 complete**, including full **Verify** and code-review with no BLOCKER/HIGH.

## Entry (same turn as Phase 3)

When Phase 3 checklist is satisfied:

1. **Do not end the turn.** Start **functional-test** immediately.
2. Human must have dev running when checks include `[browser]`; fail fast on health check per **AGENTS.md**.
3. If anything changed after Phase 3’s last full Verify, re-run **Verify** before acceptance steps.

## Run layout

| Path | Purpose |
| --- | --- |
| `validation/run-NNN/` | One Phase 4 attempt; **NNN** matches `implementation-log` **phase3_phase4_cycle** when incremented |
| `validation/latest-run.txt` | Single line: `run-NNN` pointer to the latest attempt |
| `validation/run-NNN/report.md` | Structured report (see skill) |
| `validation/run-NNN/manual-reproduction.md` | Human-runnable replay |
| `validation/run-NNN/surf-comment-draft.md` | Phase 4 comment draft (YAML `attach_paths` + body); preview only |
| `validation/run-NNN/comment-preview.txt` | Output of `bluesurf comment` preview (no `--yes`) |
| `validation/escalation.md` | After 3 failed cycles when human chooses split ticket |

Artifacts inside each run: `screenshots/`, `recordings/` (webm/mp4 when required).

## Phase 4 exit

- All applicable **Functional checks** pass (including `[negative]` / **Expect fail:** outcomes).
- Recordings: required for passing **`[browser]`** checks without `[negative]` unless waived in **report.md** (reason + screenshot substitute).
- Bounded **exploration** (≤3 user-intent steps) documented; gaps filed in `plan.md` before next Phase 3 loop if needed.
- `implementation-log.md` **Phase 4 runs** row appended.
- `surf-comment-draft.md` + `comment-preview.txt` exist; **do not publish** (Phase 5).
- Chat: **“Phase 4 complete / acceptance passed”** — then **continue Phase 5 deliver** in the same turn (**bluesurf-ticket** Work ticket step 4).

## Failure loop

On fail:

1. Update `validation/run-NNN/report.md`; summarize in chat; append **implementation-log** row as FAIL.
2. Update `plan.md` **only** when the gap is a missing/wrong scenario (new Functional check or Req), not for pure code typos.
3. Re-enter [phase-3-implement.md](phase-3-implement.md) (**implement** + **tdd**, per-slice commits, Verify, end **code-review**).
4. Re-run Phase 4 from **functional-test** step 0 (new `run-NNN`, increment cycle).

After **3** full Phase 3→4 cycles: harness **AskQuestion** — **split new Surf ticket** (write `validation/escalation.md`, human files ticket) / **continue same ticket** / **defer in Traceability**.

## Agent must not (Phase 4)

- Call ticket finished or handoff done
- Run `bluesurf ticket <CODE> done` (Phase 5 PR + **Ticket done** gates first)
- Push, open PR, or **`bluesurf ticket <CODE> comment …`** (draft + preview only; `--yes` in Phase 5)

See **functional-test** skill and **bluesurf-ticket**.

Report section template: [`../../templates/validation-report.md.template`](../../templates/validation-report.md.template).

Comment attachment spike: [spike-comment-attach.md](spike-comment-attach.md).