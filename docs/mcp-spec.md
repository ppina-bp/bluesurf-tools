# Blue Surf MCP — specification (query-only v0)

Read-only MCP server bundled with **`bluesurf`**. Mutations, SSO login, and workstore pipelines stay on the CLI. Locked by [ADR 0004](adr/0004-query-only-mcp.md).

---

## 1. Goals

| Goal | Approach |
| --- | --- |
| Discoverable Surf reads in Cursor/Codex/Claude | stdio MCP, `bluesurf_*` tools |
| One session + config | Same `loadRuntimeContext` / `createSessionClient` as CLI |
| No duplicate unofficial MCP | Setup replaces `bluesurf` / `user-bluesurf`; docs: official only |
| Skills unchanged in v0 | Agents still use `bluesurf` for pulls, moves, daily-report apply |

---

## 2. Process

| Item | Value |
| --- | --- |
| Command | `bluesurf mcp` |
| Transport | stdio (MCP SDK) |
| Working directory | Server inherits cwd; each tool may accept optional `cwd` for repo merge |
| Session | `~/.local/share/bluesurf/session/` (same as CLI) |
| Config | `~/.config/bluesurf/config.toml` + `.surf/project.toml` when `cwd` resolves a repo |

### 2.1 Harness registration

**`bluesurf setup`** (per enabled harness) and **`bluesurf upgrade`** write or refresh:

| Harness | Config target (implementation) |
| --- | --- |
| Cursor | User/project MCP config — merge server id **`bluesurf`**, command `bluesurf`, args `["mcp"]` |
| Codex | `~/.codex/config.toml` — `mcp_servers.bluesurf` |
| Claude Code | Claude MCP config — server id **`bluesurf`**, same command/args |

**Merge rule:** remove/replace existing servers named **`bluesurf`** or **`user-bluesurf`**, then register the official entry.

**`bluesurf doctor`:** if `harnesses.enabled` includes `cursor` and the official MCP entry is absent, emit a warning (not a hard fail).

---

## 3. Shared tool parameters

Unless noted, every tool accepts:

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `cwd` | string | no | Implementation repo root for `.surf/project.toml` merge (CLI `--cwd`) |
| `project_code` | string | no | Override `[surf].project_code` / `BLUESURF_PROJECT` for this call |

Resolution order matches CLI: `project_code` arg → project.toml → env → error outside repo.

---

## 4. Errors

| Condition | MCP result |
| --- | --- |
| HTTP 401 | `isError: true`, message includes `session_expired`; tell agent to run **`bluesurf login`** and retry (skills already document this) |
| Missing `project_code` | Clear error (same as CLI outside repo) |
| Invalid ticket key | Same validation as `parseTicketKey` |

No silent fallback to unauthenticated calls.

---

## 5. v0 tools (13)

All tools are **read-only**.

### 5.1 `bluesurf_session_status`

Lightweight health check (subset of doctor): config loads, session cookie file present, `bluesurf` resolvable if relevant.

**Returns:** `{ ok: string[], issues: string[] }` (same shape spirit as `runDoctor`, not necessarily identical).

---

### 5.2 `bluesurf_config_get`

**Parameters:** `key` (dot path, e.g. `ticket.done.delete_folder`)

**Returns:** merged config value (JSON-serializable).

**Maps to:** `bluesurf config get <key>`.

---

### 5.3 `bluesurf_get_current_user`

**Returns:** `GET /api/instance/currentUser` body.

**Maps to:** `client.getCurrentUser()`.

---

### 5.4 `bluesurf_list_my_projects`

**Returns:** `GET /api/user/current/project` body.

**Maps to:** `client.listMyProjects()`.

---

### 5.5 `bluesurf_get_work_item`

**Parameters:** `code` (e.g. `PRY-123`)

**Returns:** raw work item JSON from Surf.

**Maps to:** `client.getWorkItem(code)`.

---

### 5.6 `bluesurf_get_ticket_note`

**Parameters:** `code`

**Returns:** structured note object (same logic as vault `detail.md` **without writing files**): description per `ticket.description` config, bugs-detected comments section when tagged.

**Maps to:** `client.getTicketNote(code, { descriptionFormat, bugsDetectedTag })`.

---

### 5.7 `bluesurf_mine`

**Parameters:**

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `include_done` | boolean | false | Include DONE status (CLI `--all` / `mine.include_done`) |

**Returns:** JSON array of `{ sprint, items[] }` (newest sprint first), same as `bluesurf sprint all mine --json`.

**Maps to:** `groupMyTickets` + `listMyWorkItems`.

---

### 5.8 `bluesurf_get_boards`

**Returns:** board status columns per work item type for resolved `project_code` (move targets / status names).

**Maps to:** `client.getBoards(projectCode)`.

---

### 5.9 `bluesurf_daily_report_fetch`

**Parameters:** `date` (`YYYY-MM-DD`)

**Returns:** bundle from `fetchDailyReportBundle`:

```json
{
  "date": "2026-12-17",
  "report": {},
  "calendar": [],
  "workItemsEfforts": [],
  "subcategories": [],
  "projects": [],
  "cerrado": false
}
```

**Does not** run `plan` or `apply`. Confirmed reports (`cerrado: true`) are still readable.

**Maps to:** `bluesurf daily-report fetch` with `--json`.

---

### 5.10 `bluesurf_list_work_item_files`

**Parameters:** `code`

**Returns:** attachment metadata with resolved filenames (`id`, `workItemId`, `name`, `isImage`, …). **No file bytes.**

**Maps to:** `client.listWorkItemFiles(code)`.

For files on disk, agents use **`bluesurf ticket`** (workstore pull).

---

### 5.11 `bluesurf_repo_paths`

**Parameters:** optional `code` for ticket-scoped paths

**Returns:** same JSON as `bluesurf repo paths --json` or `bluesurf ticket <CODE> paths --json`.

**Maps to:** `buildWorkstorePathsReport`.

---

### 5.12 `bluesurf_ticket_status`

**Parameters:** `code`

**Returns:** same JSON as `bluesurf ticket <CODE> status --json` (`next_action`, per-stage checks).

**Maps to:** `runTicketStatus`.

---

### 5.13 `bluesurf_guide`

**Parameters:** `id` or `list: true`

**Returns:** `{ ids[] }` or `{ id, path, markdown }` from bundled phase docs.

**Maps to:** `bluesurf guide --list` / `bluesurf guide <id>`.

---

## 6. Explicitly out of scope (v0)

| Capability | Use instead |
| --- | --- |
| `move`, `comment`, `tag` | `bluesurf` CLI + skills |
| `daily-report plan` / `apply` | CLI + `bluesurf-daily-report` skill |
| Workstore writes, moves, comments, tags | `bluesurf ticket <CODE> …`, `bluesurf sprint …` (+ skills) |
| `login` | `bluesurf login` |
| `setup`, `repo init`, `upgrade`, `pr-gates` | CLI |
| Download attachment bytes | `bluesurf ticket` with `pull.download_attachments` |
| `get_kanban`, sprint row lists, granular daily-report GETs | v1 MCP read expansion |
| Write MCP tools | Later ADR only, with preview parity |

---

## 7. Implementation checklist

- [x] Add `@modelcontextprotocol/sdk` dependency
- [x] `src/mcp/server.js` — register 13 tools, shared `withSurfClient`
- [x] `bluesurf mcp` in `src/cli.js`
- [x] `installMcpForHarnesses({ home, harnesses })` — setup + upgrade
- [x] `doctor` MCP warning for Cursor
- [x] Tests: `test/mcp-*.test.js`
- [x] [setup.md](setup.md) — MCP registration

---

## 8. v1 read backlog (not v0)

- `bluesurf_get_kanban` (filter body)
- `bluesurf_list_current_sprint_rows` / `bluesurf_list_sprint_rows`
- `bluesurf_get_my_daily_report`, `bluesurf_get_google_calendar`, … (granular daily-report GETs)
- Optional `[mcp]` section in `config.toml` (server env, default cwd)

---

*Aligned with grill session 2026-12-17. Implementation status: v0 shipped in repo.*