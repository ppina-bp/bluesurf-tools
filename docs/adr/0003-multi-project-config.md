# ADR 0003: Multi-project configuration

## Status

Accepted (2026-11-23)

## Context

Developers may work on one Surf project across several git repos, or on several Surf projects on one machine. Global `config.toml` previously stored a single `surf.project_code`, which implied one default project for setup, init, and commands run outside a repo.

## Decision

- **Global** `~/.config/bluesurf/config.toml` is machine-wide only (harnesses, workstore mode, ticket defaults, session origin). It does **not** store `surf.project_code`.
- **Per repo** `.surf/project.toml` must include **`project_code`** (required). Optional keys override global.
- **Resolution** (for Surf API + workstore): `--project` → `project.toml` → `BLUESURF_PROJECT`. Outside a repo without those, commands fail with a clear message.
- **Workstore `local`**: global setup ensures `~/.local/share/bluesurf/workstore/`; each repo's `project_code` resolves to `workstore/<CODE>/`. Multiple repos with the same code share one workstore (one Surf project, many repos).
- **Setup** no longer asks for project code; **init** requires an explicit code (no default `RLD`).
- Legacy `surf.project_code` in global files is **ignored** on load; **`bluesurf doctor`** warns to remove it.
- **`bluesurf mine`**: still single-project per invocation (v1).

## Consequences

- Every implementation repo needs `bluesurf init` (or a hand-written `.surf/project.toml`).
- Running ticket/sprint commands from the tools clone or `$HOME` requires `--project` or `BLUESURF_PROJECT`.
- Existing global configs keep working after stripping the obsolete key; per-repo `project_code` drives behavior.