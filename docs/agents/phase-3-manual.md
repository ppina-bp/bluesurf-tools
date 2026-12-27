# Phase 3 — Manual checklist (non-Cursor harnesses)

When **Task** subagents **`surf-phase3-verify`** and **`surf-phase3-gate`** are unavailable (Codex, Claude Code, etc.), the **parent agent** must produce the **same markdown artifacts** and append them to `{workstore}/Tickets/{CODE}/implementation-log.md`.

Canonical process: [phase-3-implement.md](phase-3-implement.md). Structured log: `bluesurf-tools/templates/implementation-log.md.template`.

## Order

Same as Cursor: slices → **fast verify** (each slice) → **full verify** → **code-review** → **gate evidence** → **Phase 3 complete** → **functional-test** (same turn).

## Verify (fast) — manual

After each vertical-slice commit, from **Touch map** cwd, run **AGENTS.md** **Verify — fast (per slice)** commands (or lint + typecheck + targeted tests if unset).

Append a subsection under **Verify (fast)** in the log:

```markdown
### Verify (fast) — slice N — PASS | FAIL

| Step | Command | Exit | Notes |
| --- | --- | --- | --- |
| 1 | `…` | 0 | |
```

Match the table shape from **`surf-phase3-verify`** output.

## Verify (full) — manual

Before **code-review**, run every runnable row in **AGENTS.md** **Verify (CI and local gates)**. Respect **Flaky tests** retries.

Append under **Verify (full)**:

```markdown
## Phase 3 verify — PASS | FAIL

- **mode:** full
- **ticket:** PRY-XXX
- **cwd:** /absolute/path

| Step | Command | Exit | Notes |
| --- | --- | --- | --- |
```

Overall **PASS** only if every executed step exits 0. **SKIP** CI-only rows with reason from plan **Env deps** (harness attestation if required).

## Gate — manual

After **code-review** with `BLOCKER: 0` and `HIGH: 0`, self-audit using the same checks as **`surf-phase3-gate`** (read-only):

1. `plan.md` sections present; requirements listed  
2. `git merge-base HEAD <pr-target>` and slice commits since merge-base end with `({CODE})`  
3. Commit bodies reference requirement IDs (or deferrals documented)  
4. Clean working tree (or explain WIP)  
5. **Verify (full)** in log shows **PASS**  
6. Review gate block in log  

Append under **Phase 3 gate**:

```markdown
## Phase 3 gate — PASS | FAIL

| Check | Status | Evidence |
| --- | --- | --- |
| plan.md present | PASS/FAIL/WARN | |
| Requirements / touch map / seams | PASS/FAIL/WARN | |
| merge-base vs PR target | PASS/FAIL | |
| Slice commits `({CODE})` | PASS/FAIL/WARN | |
| Requirement coverage | PASS/FAIL/WARN | |
| Clean working tree | PASS/FAIL | |
| implementation-log.md | PASS/FAIL/WARN | |
| AGENTS.md no FILL | PASS/FAIL/WARN | |
| Review gate (BLOCKER/HIGH) | PASS/FAIL | |
| Full Verify | PASS/FAIL | from log |

### Blockers
- (none)

### Warnings
- …
```

**Phase 3 complete** only when manual gate is **PASS** with zero blockers.

## Honesty rule

Do not claim **PASS** without running commands. If a Verify row cannot run locally, document **SKIP** + harness attestation per [phase-3-implement.md](phase-3-implement.md).

See **surf-phase3-orchestration** skill (Cursor prompt templates) and **bluesurf-ticket**.