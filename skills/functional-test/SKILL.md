---
name: functional-test
description: Phase 4 after Phase 3 complete on a bluesurf-ticket — same agent turn. QA-shaped run of plan.md Functional checks (happy + [negative]), run-NNN validation artifacts, recordings, report, manual-reproduction, surf-comment-draft preview (no publish). Harness AskQuestion for UI runner. Failure loop max 3 Phase 3→4 cycles.
---

Blue Surf **Phase 4** acceptance after **Phase 3 complete**. Hard gate before **Phase 5 deliver** and before **`bluesurf ticket <CODE> done`** (AGENTS.md **Ticket done**).

Phase doc: `docs/agents/phase-4-functional-test.md`. Report template: `templates/validation-report.md.template`.

Do not edit Matt Pocock skills.

## Entry (same turn as Phase 3)

1. **Do not stop** after code-review.
2. Harness runner question in **step 3** — not chat-only.
3. Continue through **step 12** (or failure loop). Say **Phase 4 complete / acceptance passed** — then **bluesurf-ticket** continues **Phase 5 deliver** in the same turn (not handoff done until deliver exit).

## Prerequisites

1. **Spec** — `detail.md` + `plan.md` (**Functional checks**, **UI surface**, **Traceability**). Chat loses to `plan.md`.
2. **Phase 3 complete** — slice commits; code-review no BLOCKER/HIGH.
3. **Verify** — full **AGENTS.md** table; re-run if anything changed post–Phase 3.
4. **Dev server** — human runs app for `[browser]`; fail fast on **AGENTS.md** health check.
5. **Ticket key** — `PRY-XXX` paths.
6. **implementation-log.md** — increment `phase3_phase4_cycle`; next folder `validation/run-NNN` matches **NNN**.

## Step 0 — Open run folder

Under `{workstore}/Tickets/{code}/validation/`:

1. Determine **NNN** (match `phase3_phase4_cycle` in implementation-log).
2. Create `run-NNN/` with `screenshots/`, `recordings/`.
3. Write `latest-run.txt` containing `run-NNN` only.

All steps below write into **`run-NNN/`**, not validation root.

## Step 1 — Smoke matrix (CLI/API)

When any check is `[smoke]`, `[HITL]`, `[negative]` with smoke-primary, or untagged non-browser. **Skip** only if **every** check is `[browser]`.

Implementation cwd = **Touch map** / **Monorepo**:

1. `test:smoke` if defined
2. Else plan CLI `--help` / documented smoke
3. Else **AGENTS.md** health `curl`
4. Else full test script

Execute **every** applicable smoke-tagged check (including `[negative]` expecting CLI/API failure). On failure → **Failure loop**.

## Step 2 — Detect harness and browser capabilities

Same table as before (Cursor integrated browser, Claude in Chrome, Codex browser MCP, computer use, Playwright fallback). Record in **report.md** draft.

## Step 3 — Choose UI runner (harness — required)

When any `[browser]` check exists:

- **AskQuestion** / **AskUserQuestion** with viable runners only + **Playwright** fallback + **Other**.
- Record choice in report.

CLI/API-only with no `[browser]`: skip; smoke was the functional run.

## Steps 4–8 — Execute UI checks

Run **every** `[browser]` line (happy and `[negative]` / **Expect fail:**).

**Evidence per check:**

- Screenshots in `screenshots/` (pass and fail).
- **Recordings:** for each **passing** `[browser]` check **without** `[negative]`, save `recordings/check-NN-slug.webm` (or mp4). Playwright: enable video. If runner cannot record, **report.md** waiver row (reason + extra screenshot) — otherwise block exit.

**Negative browser checks:** assert **Expect fail:** signal (message, disabled submit, status code in network tab documented in report).

On runner failure: harness once for fallback; then continue or loop.

## Step 9 — Bounded exploration (≤3 steps)

After scripted checks **pass**, optional **3** ad-hoc steps (one **user intent** each — e.g. empty submit, refresh on error, navigate away and back).

- Document in report **Exploration**.
- If a gap is found, **append Functional checks / Req to plan.md** before the next Phase 3 loop (do not rely on exploration alone).

## Step 10 — report.md

Use `templates/validation-report.md.template` sections:

**Summary**, **Harness and runner**, **Smoke commands**, **Coverage matrix** (check # | tags | Req | result | evidence paths | redact secrets), **Failures**, **Recordings**, **Exploration**.

## Step 11 — manual-reproduction.md

Human-runnable steps; accurate runner name; mirror latest run.

## Step 12 — Surf comment draft (no publish)

1. Write `surf-comment-draft.md`:

```yaml
---
attach_paths:
  - screenshots/01-example.png
  - recordings/check-02.webm
---
Phase 4 acceptance passed for {code}.
Summary: …
PR branch: …
Latest report: validation/run-NNN/report.md
```

2. From implementation repo (or bluesurf-tools cwd with `--cwd`):

`bluesurf ticket {code} comment --body-file …/surf-comment-draft.md --attach-validation-dir …/run-NNN` (**no** `--yes`).

3. Save stdout to `comment-preview.txt`.

4. Append **implementation-log.md** **Phase 4 runs** row (SHA, runner, PASS/FAIL, path to `run-NNN/`).

Chat: **Phase 4 complete / acceptance passed** + path to `manual-reproduction.md`.

**Done when:** all applicable checks pass; report + manual-reproduction + required recordings/waivers; draft + preview exist.

## Failure loop

1. Chat summary; **report.md** FAIL; implementation-log row FAIL.
2. **plan.md** only if scenario gap (new check / Req).
3. Re-enter Phase 3: implement + tdd, slices, full Verify, code-review.
4. Phase 4 from **step 0** (new run folder, re-detect, re-ask runner).

**After 3 cycles:** harness — **split ticket** (`validation/escalation.md`, human creates Surf item) / **continue** / **defer in Traceability**.

## Out of scope

- Unit/integration ownership (**tdd**); **Verify** table (Phase 3).
- Git commit except Phase 3 fixups; **push**, PR, **`bluesurf ticket <CODE> comment … --yes`** (Phase 5 deliver), **`bluesurf ticket <CODE> done`** (Complete).