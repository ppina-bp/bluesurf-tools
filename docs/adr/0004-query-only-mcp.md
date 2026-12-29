# ADR 0004: Query-only Surf MCP

## Status

Accepted (2026-12-17)

## Context

Agents need structured, discoverable access to Blue Surf data in harnesses (Cursor, Codex, Claude Code) without always shelling out to `bluesurf`. A separate MCP (`user-bluesurf` or similar) risks duplicate session stores, config drift from `~/.config/bluesurf/config.toml`, and write tools without the CLI’s preview discipline.

The CLI already owns session replay (Playwright), merged config, vault exports, and mutations (`move`, `comment`, `tag`, `daily-report apply`). Skills own workflow (especially `bluesurf-ticket` and `functional-test`). v1 CLI spec deferred MCP config in TOML.

## Decision

- Ship a **query-only** MCP as part of `@bluepeople/bluesurf`, started via **`bluesurf mcp`** (stdio transport).
- Reuse **`loadRuntimeContext`** and **`createSessionClient`** — same session dir and HTTP client as CLI commands.
- **v0 tool set: 10 tools** (see [mcp-spec.md](../mcp-spec.md)). No mutations, no `login`, no workstore writes (`ticket`, `sprint`, `ticket <CODE> done`), no attachment **download** (metadata only).
- **Blue Surf skills stay CLI-first in v0** — no skill changes required for MCP; MCP is for ad-hoc queries and optional agent paths.
- **Official bundled MCP is canonical** — docs and setup treat other Surf MCPs as unsupported; setup **replaces** Cursor/Codex/Claude entries named `bluesurf` or `user-bluesurf` with the official server.
- **`bluesurf setup`** (when a harness is enabled) **and** **`bluesurf upgrade`** register or refresh MCP server config for **Cursor, Codex, and Claude Code**.
- **`bluesurf doctor`**: when Cursor is an enabled harness, **warn** if the official MCP entry is missing.
- **Project context**: optional **`cwd`** per tool; default `process.cwd()` for merged `.surf/project.toml` and `project_code` (same as CLI `--cwd`).
- **Tool names** use the **`bluesurf_*`** prefix in the MCP catalog.
- Planning detail: [mcp-spec.md](../mcp-spec.md).

## Consequences

- Implementation adds `@modelcontextprotocol/sdk`, a small `src/mcp/` (or equivalent) layer, CLI subcommand `mcp`, setup/upgrade/doctor hooks, and harness-specific config merge helpers.
- Agents that need board changes, comments, tags, daily-report **apply**, or workstore pulls continue to use **`bluesurf`** and existing skills.
- **functional-test** browser MCP remains separate; this ADR does not change it.
- Future **read** tools (kanban filters, sprint rows, granular daily-report GETs) are v1 MCP scope; **write** tools remain out of scope unless a later ADR explicitly adds them with CLI-equivalent preview guards.
- v2 backlog may still add `[mcp]` keys in `config.toml`; v0 wires paths via setup/upgrade only.

## Alternatives considered

- **Full read catalog in v0** — rejected; lean 10 tools ship faster, cover mine/ticket inspect/daily-report read.
- **MCP write tools** — rejected for v0; duplicate policy and higher board risk.
- **Skills prefer MCP when detected** — deferred; CLI parity and simpler rollout.
- **Cursor-only MCP wiring** — rejected; user chose all three harnesses in planning.
- **Docs-only MCP install** — rejected; setup/upgrade own registration.