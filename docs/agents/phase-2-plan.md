# Phase 2 — Plan (agentic SDLC)

Phase 2 turns pulled Surf material into a **durable contract** before any product implementation. Phase 1 ends with `detail.md` and `pull.json`; Phase 3 (**implement** / **tdd**) starts only when Phase 2 exit criteria are met.

**Ground truth skills:** **bluesurf-ticket** (Plan, Work ticket), **grilling** (content only), **diagnosing-bugs** (diagnose lane), **functional-test** (consumes Functional checks).

## Prerequisites

- Phase 1 complete: [`phase-1-pull.md`](phase-1-pull.md)
- Routing read from `pull.json` → `next_step`
- Template for the plan file: `bluesurf guide plan-template` (or [`../../templates/plan.md.template`](../../templates/plan.md.template))
- This phase spec: `bluesurf guide plan` — do not search the filesystem for `phase-2-plan.md`

## Phase 2 start — AGENTS preflight (early)

As soon as Phase 2 begins (before grilling, diagnosing, or drafting `plan.md`), read the implementation repo **AGENTS.md**. If **Verify**, **Functional testing**, **Flaky tests**, or **Ticket done** is missing or any cell is `FILL`, **stop** and send the human to `bluesurf-tools/templates/AGENTS.md.template` or **wizard**. Do not spend grill rounds on a ticket you cannot verify or close.

Re-check the same sections immediately before Phase 3; the hard block still applies at implement time.

## Plan artifact

| Path | Writer | Purpose |
| --- | --- | --- |
| `{workstore}/Tickets/{CODE}/plan.md` | Agent | Confirmed plan for implement + functional-test |
| `{workstore}/Tickets/{CODE}/diagnose-outcome.json` | Agent | Harness step 1 — lane accepted or declined |
| `{workstore}/Tickets/{CODE}/diagnose-context.md` | Agent | Diagnose lane — env + repro prerequisites |
| `{workstore}/Tickets/{CODE}/investigation.md` | Agent | Diagnose lane — post-diagnose findings |
| `detail.md` | CLI (`bluesurf ticket`) | Surf source; do not append plan here |

Chat should summarize and point at `plan.md`; do not rely on chat history as the only spec.

## Entry routes (`next_step`)

| `next_step` | Phase 2 path |
| --- | --- |
| `ask_diagnose` | Unified **bug lane** — [`phase-2-diagnose.md`](phase-2-diagnose.md) / `bluesurf guide phase-2-diagnose`. |
| `grill` | Run **grilling** (see harness delivery below). |
| `implement` | Skip grill choice; still complete full `plan.md` and sign-off. |
| `ask_user` | Harness **AskQuestion**: grill vs implement (recommended: grill). |

`pull.json` sets `diagnose_lane: true` when the item has the **Bugs Detected** tag (`diagnose_reason: bugs_detected_tag`) or its Surf type is in `ticket.diagnose_types` (default **Bug**, **Issue**; `diagnose_reason: work_item_type`). Routing wins over `ticket.after_pull`.

After Phase 1, do **not** edit the implementation repo for product fixes until Phase 2 exit (see diagnose-lane exception below).

## Diagnose lane

When `pull.json` has `diagnose_lane: true`, complete **[phase-2-diagnose.md](phase-2-diagnose.md)** before `plan.md`. Index: **[diagnose-lane-map.md](diagnose-lane-map.md)**. **Bugs Detected** does not bypass diagnose or post-diagnose grill vs implement.

## `plan.md` required sections

Use the template headings. When a section does not apply, write **`None`** (Dependencies) or leave checkboxes unchecked (Security).

| Section | Required |
| --- | --- |
| Summary | Always |
| In scope / Out of scope | Always |
| Requirements | Always — numbered IDs (`R1`, `R2`, …) for Spec review and slice commits |
| Touch map | Always — packages/paths; Phase 3 cwd and Verify |
| Test seams | Always — table with **Covers Req** per seam (**tdd** / unit layer) |
| UI surface | Always — `api_consumes_ui`, **Touched API → UI flow** (browser coupling gate) |
| Approach | Always |
| Evidence | Always when attachments exist under `attachments/` |
| Traceability | Always — Source → Functional check # → Req ID |
| Env deps | Always (`None` if empty) — services, CI-only Verify, attestation rules |
| Dependencies | Always (`None` if empty) |
| Security / migrations | Always — checklist; harness confirm if any box checked |
| Repro | When diagnose lane was accepted (`diagnose-outcome.json` with `declined: false`) |
| Functional checks | Always — numbered, observable pass/fail |
| Verify | Always — full table from implementation repo **AGENTS.md** |
| Review baseline | Always — **PR target branch** and **Feature branch** name (e.g. `feat/{CODE}-slug`; branch is created at Phase 3 start, not during Phase 2) |
| Preflight | Always — Phase 2 gates checklist |

### Traceability (diagnose lane)

Map every material row from **## Description**, **## Comments**, and **investigation.md** to a Functional check # or an explicit **out of scope** note. **Bugs Detected** regressions still require each `## Comments` row covered.

### Repro vs Functional check #1 (diagnose lane accepted)

- **Repro** holds the single tight, agent-runnable command from diagnosing-bugs Phase 1.
- **Functional check #1** must exercise the **same scenario** (acceptance wording, not only debug phrasing).

### Evidence (attachments)

- List **all** files under `Tickets/{CODE}/attachments/`.
- **Read** any attachment referenced in description/comments and any spec-like file (pdf, doc, mockup images).
- Record what you read in Evidence.

### Functional checks — shape

Each numbered check must be executable without invention:

1. **Type** — one primary tag: `[smoke]`, `[browser]`, or `[HITL]`. Optional modifier: `[negative]` (stack after primary, e.g. `[browser][negative]`).
2. **Steps** — what to do (navigate, call API, run script).
3. **Signal** — command, URL, selector, or exit code to observe.
4. **Pass** — exact expected outcome. For `[negative]`, pass line **must** start with **`Expect fail:`** (observable error UI, status code, or message).

Group **Happy path** and **Negative / validation** subsections when it helps QA readability.

**Traceability gate (hard block at sign-off):** every **R#** maps to ≥1 Functional check #; every check # maps to ≥1 **R#**.

**UI surface gate:** when `api_consumes_ui` is **yes**, each row in **Touched API → UI flow** must have a corresponding `[browser]` check (Phase 2 sign-off and Phase 3 exit re-check).

**Good:** `curl -sf http://localhost:3000/api/health` exits 0. **Bad:** “App works.”

More examples:

| Good | Bad |
| --- | --- |
| Check 2 `[browser]`: Log in as `E2E_USER`; `/dashboard` shows heading `Projects`. | Check 2: Login flow works. |
| Check 3 `[browser][negative] Expect fail:` Submit empty email; inline `Email required`; no network POST. | Check 3: Validation works. |
| Check 1 `[smoke]`: `pnpm test:smoke` exits 0. | Check 1: Tests pass. |

functional-test runs smoke (step 1) when any check is `[smoke]` or non-browser; `[browser]` checks use the harness runner question in Phase 4; `[HITL]` is documented in `manual-reproduction.md`.

## Grilling in an agentic harness

The **grilling** skill text may show in-chat numbered rounds. For Surf tickets, **decisions** still go through the harness:

- Use **AskQuestion** / **AskUserQuestion** per round (one form with the whole frontier), with recommended options — not plain-chat “which do you prefer?” polls.
- Look up **facts** yourself (tools, subagents); do not ask the user for discoverable facts.

**Grill path exit:** When the grilling frontier is empty and the user confirms shared understanding, write `plan.md`. That confirmation is the sign-off; no second harness “Plan ready?” unless Security checklist items are checked.

## Sign-off (harness — no grill confirm)

Use when the user chose **implement** after post-diagnose (or after declining diagnose), **`next_step` is `implement`**, or the user chose implement after `ask_user`:

1. Write `plan.md`.
2. Harness **AskQuestion**: “Plan ready for implement?” — **Yes** / **Revise** (block Phase 3 until Yes).
3. If `plan_stale` was set on re-pull, require **Yes** again after revising `plan.md`.

If Security / migrations has any box checked, harness-confirm with the human before Phase 3 regardless of path.

## AGENTS.md preflight (hard block)

Same bar as **Phase 2 start** above. Before starting **implement**, confirm again that **Verify**, **Functional testing**, **Flaky tests**, and **Ticket done** have no `FILL` cells. If anything regressed, stop and ask the human to fill from `bluesurf-tools/templates/AGENTS.md.template` (or **wizard** for auth capture). Do not start Phase 3.

## Diagnose lane — repo edits before `plan.md`

- Allowed: **temporary** diagnosing-bugs work — tagged `[DEBUG-…]` logs, throwaway harness files, instrumentation.
- Not allowed: product fix, regression test commit, or feature work until `plan.md` exists and sign-off rules above are satisfied.

## Re-pull and stale plans

When `bluesurf ticket` runs again and `plan.md` already exists:

- `pull.json` includes `plan_stale: true` and `warnings` contains `plan_stale`.
- Agent must diff `detail.md`, revise `plan.md`, and obtain sign-off again before Phase 3.
- `validation/` is unchanged (see Phase 1).

## Escalate out of ticket Phase 2

Stop ticket implementation and recommend **wayfinder** → **to-spec** → **to-tickets** when:

- Grilling exceeds **two rounds** without an empty frontier and the ticket is still foggy.
- Acceptance requires **multi-repo** or program-level product decisions not on the ticket.
- Traceability cannot map comments to checks without new Surf work items.

Document the trigger in chat; split follow-up work into new tickets. No new `pull.json` `next_step` value in v1.

## Phase 2 exit (done planning)

All must be true:

- [ ] `plan.md` exists with required sections
- [ ] Functional checks are numbered, tagged (`[smoke]` / `[browser]` / `[HITL]`, optional `[negative]`), and observable
- [ ] Traceability complete: bidirectional **R#** ↔ check #; Bugs: every comment row
- [ ] **UI surface** filled; if `api_consumes_ui` is yes, every touched API has a `[browser]` check
- [ ] Diagnose lane: `diagnose-outcome.json`; if not declined, `diagnose-context.md` + `investigation.md`; post-diagnose grill/implement recorded
- [ ] `bluesurf ticket <CODE> check implement` passes (includes diagnose artifacts when required)
- [ ] Sign-off per path (grill: shared understanding in chat; implement-skipped grill: harness **Yes**)
- [ ] AGENTS.md preflight: no `FILL` blockers
- [ ] If `pull.json` has `plan_stale`, plan revised after re-pull
- [ ] **Read-back in chat** — three bullets (scope, approach, how you will verify) plus the absolute path to `plan.md`
- [ ] **Review baseline** includes **Feature branch** and **PR target branch** (not only PR target)

Then proceed to Phase 3: [`phase-3-implement.md`](phase-3-implement.md) (**bluesurf-ticket** Work ticket).

## Agent must not (Phase 2)

- Start product implementation in the implementation repo before Phase 2 exit
- Skip **Functional checks** or vague checks with no signal
- Use plain-chat grill/implement polls when the harness question tool exists
- Skip `ask_diagnose` harness, `diagnose-outcome.json`, or post-diagnose grill/implement on diagnose-lane tickets
- Ignore `plan_stale` and implement against an old plan

See **bluesurf-ticket** skill and [`../design.md`](../design.md).