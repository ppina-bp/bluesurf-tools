# Diagnose lane — documentation map

Quick index for agents and humans. Ground truth for behavior: **bluesurf-ticket** skill → this map → linked files.

## When does the lane apply?

| Signal | Source |
| --- | --- |
| `pull.json` → `diagnose_lane: true` | `bluesurf ticket <CODE> pull --json` |
| `diagnose_reason` | `bugs_detected_tag` (Surf tag) or `work_item_type` (default types Bug, Issue) |
| `next_step: ask_diagnose` | Routing wins over `ticket.after_pull` |

Config: `ticket.bugs_detected_tag`, `ticket.diagnose_types` — [cli-spec.md](../cli-spec.md) §5.4.

## Flow (Phase 1 → Phase 2 only)

```
pull → ask_diagnose (harness) → diagnose-outcome.json
  → declined? → grill|implement harness → plan.md
  → accepted? → diagnose-context.md → diagnosing-bugs → investigation.md
      → grill|implement harness → plan.md → check implement → Phase 3…
```

Full spec: [phase-2-diagnose.md](phase-2-diagnose.md). Diagram in chat history or phase-2-plan link.

## Workstore artifacts

| File | Phase | Required for `check implement` |
| --- | --- | --- |
| `detail.md` | 1 | Always |
| `pull.json` | 1 | Always |
| `diagnose-outcome.json` | 2 step 1 | When `diagnose_lane` (declined or not) |
| `diagnose-context.md` | 2 step 2b | When diagnose lane accepted (`declined: false`) |
| `investigation.md` | 2 step 3 | When diagnose lane accepted |
| `plan.md` | 2 exit | Always |

Optional: `validation/run-000-investigation/` (captures).

## Skills (Matt Pocock — read only)

| Skill | Role in lane |
| --- | --- |
| **bluesurf-ticket** | Orchestration after pull |
| **diagnosing-bugs** | Step 3 reproduction loop |
| **grilling** | After step 5 if grill chosen |
| **AskQuestion** / harness | Steps 1, 2a, 4–5 |

## Repo package (`bluesurf-tools`)

| Area | Path |
| --- | --- |
| Routing | `src/ticket-diagnose.js`, `src/pull-manifest.js` |
| Implement gate | `src/diagnose-lane-check.js`, `src/ticket-phase-check.js` |
| Paths | `src/workstore-paths.js`, `src/vault.js` |
| Skill | `skills/bluesurf-ticket/SKILL.md` |
| Templates | `templates/diagnose-context.md.template`, `templates/investigation.md.template` |

## Phase docs

| Doc | `bluesurf guide` id |
| --- | --- |
| [phase-1-pull.md](phase-1-pull.md) | `pull` |
| [phase-2-diagnose.md](phase-2-diagnose.md) | `phase-2-diagnose` |
| [phase-2-plan.md](phase-2-plan.md) | `plan` |
| This map | — |

## MCP / status

| Tool / command | Field |
| --- | --- |
| `bluesurf ticket <CODE> status --json` | `next_action`, `diagnose_lane`, `pull_warnings` |
| `bluesurf ticket <CODE> paths --json` | `diagnose_context_*`, `investigation_*`, `diagnose_outcome_*` |

Handoff strings: `src/ticket-handoff.js` (`ask_diagnose`, `diagnose`).

## Related ticket config

| Key | Effect |
| --- | --- |
| `ticket.after_pull` | Used only when **not** on diagnose lane |
| `ticket.bugs_detected_tag` | Tag + comments on pull; triggers lane |
| `ticket.diagnose_types` | Surf types that trigger lane |

## Out of scope

Phase 3 implement, Phase 4 functional-test, Phase 5 deliver — unchanged; they consume `plan.md` only.