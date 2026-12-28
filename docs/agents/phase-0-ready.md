# Phase 0 — Ready to pull

Phase 0 confirms the **machine and target implementation repo** can run **`bluesurf ticket`** without wasting an agent turn on missing init, session, or workstore configuration. No Surf ticket code is required yet.

Phase 1 ([phase-1-pull.md](phase-1-pull.md)) begins when you run `bluesurf ticket <CODE> pull`.

## Done when

```bash
bluesurf repo doctor --cwd <implementation-repo> --json
```

- Exits **0**
- JSON has **`ok: true`** and **`checks.issues`** is empty

Agents may use human `bluesurf doctor` (no `--json`) in a pinch; JSON is preferred for parsing.

## What doctor checks (implementation repo)

| Check | Failure means |
| --- | --- |
| `bluesurf` on PATH | Install or `npm link` the CLI |
| Config merges | Fix `~/.config/bluesurf/config.toml` / `.surf/project.toml` |
| Git worktree → `project.toml` at **git root** | `bluesurf repo init` at repo root |
| `project_code` set | Edit `project.toml` or re-run init |
| **`AGENTS.md` present** at project root | `bluesurf repo init` |
| **`AGENTS.md` Phase 3** (Verify, fast Verify, Flaky tests) | Warnings in doctor when still `FILL` or missing |
| Workstore root exists and is readable | Run `setup`, fix `workstore` in config |
| Session cookie file | `bluesurf login` (human finishes SSO) |
| Node / Cursor MCP | Warnings per `runDoctor` (Node &lt; 22, MCP not registered) |

**Soft policy for Phase 1:** run doctor when a pull fails or paths/session are unclear — not necessarily before every pull in every chat.

## Non-git implementation root

A plain directory with `.surf/project.toml` (init via `--cwd`) follows the same checks: project file, **AGENTS.md**, workstore, session. No git-root rule.

## Outside any init repo

Pulls using only **global/local workstore** and `--project` / env use **machine-level** doctor from any cwd:

- PATH, global config, session, writable configured workstore
- No `AGENTS.md` (no project root)

## JSON shape (`schema_version` 1)

```json
{
  "schema_version": 1,
  "ok": true,
  "checks": { "ok": ["…"], "issues": [], "warnings": ["…"] },
  "project_root": "/path/to/repo",
  "workstore_root": "/path/to/workstore/PRY"
}
```

For workstore root: **`bluesurf repo paths --json`**. Per ticket: **`bluesurf ticket <CODE> paths --json`** (no session). After pull, `pull.json` includes a `paths` object.

## Human setup (once)

| Step | Command |
| --- | --- |
| Machine | `bluesurf setup` |
| Session | `bluesurf login` |
| Each implementation repo | `bluesurf repo init` (defaults `.bluesurf/` workstore), then **`bluesurf-project-setup`** skill to fill `AGENTS.md` |

See [setup.md](../setup.md) and [cli-spec.md](../cli-spec.md).

## MCP

`bluesurf_session_status` (Cursor MCP) is optional convenience; **doctor CLI** is the canonical Phase 0 check.

## Agent must not (Phase 0)

- Glob or search the home directory for workstore vault names or `Tickets/<CODE>/` — use `bluesurf repo paths` / `bluesurf ticket <CODE> paths`
- Pull a ticket to “discover” missing init — run doctor first when errors are environmental
- Treat **Ticket done** gates in AGENTS.md as Phase 0 (those matter at **complete**, not before pull)