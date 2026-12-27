# Cursor agents (template)

Canonical subagent definitions live in the package **`cursor-agents/`** directory (not copied per implementation repo).

`bluesurf setup --cursor` and `bluesurf upgrade` symlink them into **`~/.cursor/agents/`**.

| Agent | Purpose |
| --- | --- |
| `surf-phase3-verify` | Run AGENTS.md Verify (`fast` per slice, `full` before code-review) |
| `surf-phase3-gate` | Read-only Phase 3 exit audit before functional-test (needs full verify report) |

Implementation repos may add project-specific agents under **`.cursor/agents/`** (higher priority than user agents). See `docs/agents/phase-3-implement.md`.