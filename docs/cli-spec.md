# Bluesurf CLI — specification (v1)

Global command: **`bluesurf`** (`npm i -g @bluepeople/bluesurf`).

This document is the single source of truth for setup, init, workstore, configuration, skills invocation, and phased delivery. It supersedes scattered notes in README for end-user install once the CLI ships.

---

## 1. Goals

| Goal | Approach |
| --- | --- |
| Unopinionated storage | **Workstore** — any directory (Obsidian vault, plain folder, XDG per project, or repo-local) |
| One install path | Global npm package; session/state under XDG |
| Per implementation repo | `bluesurf repo init` → `AGENTS.md`, `.surf/project.toml`, project `.cursor/rules` |
| Agent skills | Call **`bluesurf`** on PATH only (not `npm run` from a clone) |
| Tweaks | TOML config: global defaults + per-repo overrides |
| Ticket complete | **AGENTS.md** = implementation gates; **config** = whether workstore folder is deleted |

---

## 2. Layout on disk

```text
~/.config/bluesurf/
  config.toml                 # machine defaults (bluesurf setup)

~/.local/share/bluesurf/
  session/                    # cookies, Playwright chromium profile
  workstore/<project_code>/   # when workstore.kind = "local"

<implementation-repo>/
  AGENTS.md
  .surf/project.toml          # repo overrides
  .cursor/rules/              # repo-specific rules (init)
  .bluesurf/                  # optional; when workstore.kind = "repo"
```

Package install (global):

```text
$(npm root -g)/@bluepeople/bluesurf/
  skills/                     # bundled Blue Surf skills (symlinked by setup)
  templates/
```

**Dev override:** `config.toml` → `[skills].source = "/path/to/bluesurf-tools"` relinks to clone instead of package tree.

---

## 3. Command surface

### 3.1 Machine & docs

| Command | Purpose |
| --- | --- |
| `bluesurf setup` | Harnesses, skills links, rules, workstore defaults, login if no session |
| `bluesurf login` | Headed SSO; session under `~/.local/share/bluesurf/session/` |
| `bluesurf upgrade [--with-matt]` | Relink bundled skills and managed rules |
| `bluesurf config get <dot.key> [--cwd path]` | Merged config value |
| `bluesurf pr-gates [--cwd path] [--base origin/dev] [--mode full\|fast] [--skip-verify] [--json]` | AGENTS.md Phase 3 checks + verify commands (also used from `ticket check implement` and CI) |
| `bluesurf mcp` | stdio MCP server ([mcp-spec.md](mcp-spec.md)) |
| `bluesurf guide <id>` \| `bluesurf guide --list` | Bundled phase markdown on stdout (`ready`, `pull`, `plan`, `implement`, `acceptance`, `deliver`, `plan-template`, `manual`; `0`–`5` aliases) |
| `bluesurf daily-report fetch\|plan\|apply <date> …` | Daily report flow |

### 3.2 Repo (implementation repo scope)

| Command | Purpose |
| --- | --- |
| `bluesurf repo init` | `AGENTS.md`, `.surf/project.toml`, `.cursor/rules`, optional `.bluesurf/`; hints **`bluesurf-project-setup`** |
| `bluesurf repo paths [--cwd path] [--json]` | `workstore_root`, `implementation_repo`, layout (**no ticket**; no session) |
| `bluesurf repo doctor [--cwd path] [--json]` | PATH, session, MCP, **AGENTS.md** FILL; JSON includes `phases.ready`, `phases.pull_ready`, `phases.plan_ready` ([phase-0-ready.md](agents/phase-0-ready.md)) |

Nested help: `bluesurf repo --help`, `bluesurf ticket --help`, `bluesurf sprint --help`.

### 3.2a Removed top-level commands

The CLI does **not** accept legacy flat commands (`init`, `mine`, `move`, `comment`, `tag`, `ticket-done`, `sprint-review`, bare `ticket <CODE>`, `agents phase`). They fail with `Unknown command`. Migration table: [cli-map.md](cli-map.md).

### 3.3 Ticket (`<CODE>` always first)

| Command | Purpose |
| --- | --- |
| `bluesurf ticket <CODE> pull [--json]` | Pull into workstore; `detail.md` + `pull.json` |
| `bluesurf ticket <CODE> read <detail\|plan\|pull\|implementation-log> [--json]` | File on stdout; `pull` + `--json` emits structured `{ manifest }` |
| `bluesurf ticket <CODE> paths [--json]` | Ticket-dir + validation paths + `exists` |
| `bluesurf ticket <CODE> status [--json]` | Artifacts + `implement` / `acceptance` / `deliver` checks + `next_action` |
| `bluesurf ticket <CODE> handoff [--json]` | Same as `status` plus harness skill + suggested CLI for `next_action` |
| `bluesurf ticket <CODE> check implement\|acceptance\|deliver [--json]` | Single-stage gate; `implement` accepts `--base`, `--mode full\|fast`, `--skip-verify` |
| `bluesurf ticket <CODE> done` | Workstore lifecycle; honors `ticket.done.delete_folder` |
| `bluesurf ticket <CODE> move <status> [--yes]` | Board move (preview unless `--yes`) |
| `bluesurf ticket <CODE> comment … [--yes]` | Surf comment + attachments; publish writes `validation/<run>/comment-published.json` when a run exists |
| `bluesurf ticket <CODE> tag --add … [--yes]` | Project tags |

### 3.4 Sprint (`<selector>` then subcommand; default selector `current`)

| Command | Purpose |
| --- | --- |
| `bluesurf sprint [current\|previous\|<N>] note` | Write sprint markdown note |
| `bluesurf sprint … mine [--json]` | Your tickets in that sprint (`--json`: `schema_version` 2 with `by_type[]` only, priority-sorted per type) |
| `bluesurf sprint all mine [--json]` | Cross-sprint list (`all` only with `mine`) |
| `bluesurf sprint previous\|<N> review` | Sprint review note |
| `bluesurf sprint list [--json]` | Sprint numbers/names from your assigned work items |

**`--cwd <path>`** (v1): all workstore-aware commands resolve `project.toml` from this directory (default: `process.cwd()`).

Flags (non-exhaustive):

- `--project <code>` — override `[surf].project_code` for one invocation
- `--json` — machine-readable output where supported

Wizard flags skip that question even in a terminal. `setup` and `repo init` are the only commands that prompt. Agent commands stay flags and `--json`.

`bluesurf setup` flags, beside `--cursor`, `--codex`, `--claude`, and `--all`:

- `--workstore path|local` — `repo` is rejected; that choice is `bluesurf repo init --in-repo`
- `--workstore-root <path>` — not valid with `--workstore local`
- `--tickets-dir <name>`, `--sprints-dir <name>`
- `--delete-folder` / `--no-delete-folder`
- `--download-attachments` / `--no-download-attachments`
- `--after-pull ask|grill|implement`

A harness flag adds to the saved list. `--all` enables Cursor, Codex, and Claude Code. Only the terminal multiselect can remove a harness.

`bluesurf repo init` flags: `--cwd <path>`, `--project <code>`, `--in-repo`, `--tracked` / `--no-tracked` (`--tracked` requires `--in-repo`).

Contradictory flags exit before any prompt or write. Resolution order for an answer that was not flagged: process environment (`OBSIDIAN_VAULT`, `BLUESURF_WORKSTORE_ROOT`, `BLUESURF_WORKSTORE_KIND`), then the existing config file. The clone `.env` does not answer the wizard.

---

## 4. Workstore backends

| `kind` | Set where | Resolved root |
| --- | --- | --- |
| `path` | setup → global; override in project.toml | `<absolute-root>/<project_code>/` (shared vault; per-Surf-project slice) |
| `local` | setup default; override per repo | `~/.local/share/bluesurf/workstore/<project_code>/` |
| `repo` | **`bluesurf repo init` default**; override in project.toml | `<repo_root>/<workstore.root>` e.g. `.bluesurf/` |

**Precedence:** merge config for `cwd` (or `--cwd`):

1. `.surf/project.toml` `[workstore]` and other sections
2. `~/.config/bluesurf/config.toml`
3. Built-in defaults

**Project context (workstore commands):** When `cwd` is inside a **git worktree**, `.surf/project.toml` must live at the **git repository root** (not a nested package). Workstore-aware commands require it; `--project` / `BLUESURF_PROJECT` are ignored in git. Outside git, walk up for `project.toml` or use `--project` / env. **`bluesurf login`** and **`bluesurf repo doctor`** load global config without requiring init.

**Path layout migration:** Older flat vaults (`Tickets/CODE` directly under the vault root) are not read automatically. Move notes to `<vault>/<project_code>/Tickets/CODE/` once per Surf project code.

**Phase 1 pull manifest:** On success, `Tickets/{CODE}/pull.json` (`schema_version` 1) records `note_path` / `manifest_path`, nested **`paths`**, Surf status/sprint, `next_step`, `plan_stale`, `warnings`. With `--json`, stdout is the manifest. **`bluesurf repo paths`** / **`bluesurf ticket <CODE> paths`** resolve layout without pulling.

**Agents:** never Glob vault names under home — use **`bluesurf guide`**, **`bluesurf repo paths`**, **`bluesurf ticket <CODE> paths|read|status`**.

**Safety (repo kind):** read/write/delete only under:

- `{root}/{layout.tickets}/**`
- `{root}/{layout.sprints}/**`

**Default layout:**

```toml
[workstore.layout]
tickets = "Tickets"
sprints = "Sprints"
```

Legacy Blue People paths (`Proyect/Tickets`) remain valid if set explicitly.

**Repo + git:** default `workstore.vcs.tracked = false` → init adds `.bluesurf/` to `.gitignore`. Set `tracked = true` to commit notes in-repo.

---

## 5. Configuration schema

Types and defaults. Keys omitted in `project.toml` inherit from global.

### 5.1 Meta & Surf

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `version` | int | `1` | Config schema version |
| `surf.origin` | string | `https://surf.bluepeople.com` | Surf base URL |
| `surf.project_code` | — | — | **Not in global config.** Set `project_code` in each repo's `.surf/project.toml` (or pass `--project` / `BLUESURF_PROJECT` when not in a repo). |

### 5.2 Workstore

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `workstore.kind` | enum | `path` | `path` \| `local` \| `repo` (repo only in project.toml) |
| `workstore.root` | string | — | Absolute path if `path`; relative to repo if `repo` |
| `workstore.layout.tickets` | string | `Tickets` | Relative dir under root |
| `workstore.layout.sprints` | string | `Sprints` | Relative dir under root |
| `workstore.vcs.tracked` | bool | `false` | Repo workstore: commit vs gitignore |

### 5.3 Harnesses & skills install (global)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `harnesses.enabled` | string[] | `["cursor","codex","claude"]` | Last setup selection |
| `skills.matt_pocock` | bool | `true` | Run `npx skills add mattpocock/skills` on setup |
| `skills.source` | string? | — | Dev: path to skills repo for symlinks |

### 5.4 Ticket & pull

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `ticket.bugs_detected_tag` | string | `Bugs Detected` | Part of diagnose lane; includes `## Comments` on pull |
| `ticket.diagnose_types` | string[] | `["Bug","Issue"]` | Surf types that route to `next_step: ask_diagnose` |
| `ticket.after_pull` | enum | `ask` | `ask` \| `grill` \| `implement` when not on diagnose lane |
| `ticket.commit_subject_prefix` | bool | `true` | When true, `bluesurf pr-gates` / `ticket check implement` require `(CODE)` on branch commit subjects |
| `ticket.description` | enum | `html` | `html` \| `strip_html` \| `markdown` in `detail.md` |
| `ticket.comment.on_handoff` | enum | `ask` | Phase 5 deliver: `ask` \| `publish` \| `skip` Surf acceptance comment |
| `ticket.done.delete_folder` | bool | `true` | `bluesurf ticket <CODE> done` removes ticket dir when true |
| `pull.download_attachments` | bool | `true` | Download attachment bytes on pull |

### 5.5 Sprint, mine, move, daily report

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `sprint.sort` | enum | `priority` | `priority` \| `code` \| `status` |
| `mine.include_done` | bool | `false` | Default for `sprint … mine` without `--all` |
| `move.require_preview` | bool | `true` | **Skill-only** in v1; CLI does not enforce |
| `daily_report.hours_cap` | number | `8` | Plan step trims to this total |

---

## 6. Example files (with values)

### 6.1 Global — `~/.config/bluesurf/config.toml`

Typical machine after `bluesurf setup` (Obsidian vault on disk, delete folders on done, ask after pull):

```toml
version = 1

[surf]
origin = "https://surf.bluepeople.com"

[workstore]
kind = "path"
root = "/Users/patopina/BluePeople"

[workstore.layout]
tickets = "Tickets"
sprints = "Sprints"

[harnesses]
enabled = ["cursor", "codex", "claude"]

[skills]
matt_pocock = true
# source = "/Users/patopina/Projects/bluesurf-tools"  # dev only

[ticket]
bugs_detected_tag = "Bugs Detected"
diagnose_types = ["Bug", "Issue"]
after_pull = "ask"
commit_subject_prefix = true
description = "html"

[ticket.comment]
on_handoff = "ask"   # ask | publish | skip

[ticket.done]
delete_folder = true

[pull]
download_attachments = true

[sprint]
sort = "priority"

[mine]
include_done = false

[move]
require_preview = true

[daily_report]
hours_cap = 8.0
```

**XDG per-project default** (no Obsidian path):

```toml
[workstore]
kind = "local"
# root unused; per-repo project_code → ~/.local/share/bluesurf/workstore/<CODE>/
```

### 6.2 Per-repo — `.surf/project.toml`

**Override-only init** (only keys that differ + required identity):

```toml
version = 1
project_code = "PRY"

# Keep ticket notes in repo; do not delete on done
[ticket.done]
delete_folder = false

[workstore]
kind = "repo"
root = ".bluesurf"

[workstore.vcs]
tracked = false
```

**Full override example** (client app + strip HTML + cap hours):

```toml
version = 1
project_code = "PRY"

[workstore]
kind = "path"
root = "/Users/patopina/BluePeople"

[ticket]
description = "strip_html"
after_pull = "grill"

[daily_report]
hours_cap = 7.5
```

### 6.3 Resolved workstore paths (examples)

| Scenario | `ticket <CODE> done` with delete | `detail.md` path |
| --- | --- | --- |
| Global `path` + layout `Tickets` | removes dir | `/BluePeople/PRY/Tickets/PRY-123/detail.md` |
| Global `local` + code `RLD` | removes dir | `~/.local/share/bluesurf/workstore/RLD/Tickets/RLD-100/detail.md` |
| Repo `.bluesurf` + `delete_folder = false` | no-op | `<repo>/.bluesurf/Tickets/PRY-123/detail.md` |

Validation artifacts (functional-test): `{tickets}/{CODE}/validation/` (skill path unchanged; workstore-relative).

---

## 7. `bluesurf setup` wizard (order)

Prompt flow (`@clack/prompts`), same family as `npx skills`. A terminal walks every step below that this run did not lock with a flag or workstore environment variable. A later run pre-fills from `config.toml` and writes a merge, so keys outside this list stay. Esc or Ctrl-C writes nothing. A missing workstore root is created before the config file; if that fails, the config stays unwritten.

1. Harnesses: Cursor / Codex / Claude (multiselect; at least one)
2. Workstore mode: **folder path** | **local share** (`~/.local/share/bluesurf/workstore/`; per-repo `<CODE>/` subdirs come from `project.toml`)
3. Subdirs: tickets / sprints (defaults `Tickets`, `Sprints`; a blank answer keeps the default)
4. Short personalization: `delete_folder`, `download_attachments`, `after_pull`
5. Optional advanced: edit `config.toml` later. The wizard does not ask those keys.
6. `npm install`; Matt Pocock via `npx skills` with `-y` (no second wizard); symlink skills; install rules
7. `bluesurf login` if no session

Clearing a harness in the multiselect removes that harness’s own Blue Surf skill symlinks and the rules setup wrote for it. `~/.agents/skills` and Matt Pocock skills stay. An install failure after the config is written leaves that config in place.

Does **not** set `workstore.kind = "repo"` — that is **`bluesurf repo init`**.

---

## 8. `bluesurf repo init` wizard (order)

1. Confirm the git toplevel. `--cwd` skips this and uses the path given. With no terminal, init proceeds only when the current directory is that toplevel; otherwise it exits and names `--cwd`. Answering no exits and names `--cwd`.
2. `project_code` (required; no default — enter the Surf small code, or `bluesurf repo init --project <CODE>`)
3. Workstore: inherit global | **in repo** (`.bluesurf/`) — **default: in repo** on first init
4. If repo workstore: whether git tracks it. The `.gitignore` line `.bluesurf/` follows that answer, on the first run and on a later one. Other gitignore lines stay. The `.bluesurf/` directory is created and is not deleted when a later init inherits the global workstore.

Files are written only after the last answer. A later init rewrites `.surf/project.toml` (override-only, plus `project_code`, plus a repo workstore when chosen, preserving other keys already in that file). It does not replace an existing `AGENTS.md` or `.cursor/rules/bluesurf-project.mdc`. When those files are missing, init writes `AGENTS.md` from the template and a minimal `.cursor/rules/bluesurf-project.mdc`.

---

## 9. Ticket complete flow

```text
functional-test passed
        │
        ▼
AGENTS.md Ticket done — all gates true?
        │ no ──► stop (folder unchanged)
        ▼ yes
bluesurf ticket CODE done [--cwd repo]
        │
        ├─ ticket.done.delete_folder = true  ──► remove Tickets/CODE/
        └─ ticket.done.delete_folder = false ──► exit 0, message: workstore kept
```

**AGENTS.md** still lists PR/CI/push gates. It does **not** need a row for “delete folder”; that is **config only**.

---

## 10. Skills → CLI (mandatory wording)

| Skill | Commands |
| --- | --- |
| bluesurf-ticket | `bluesurf repo doctor`, `bluesurf ticket CODE pull`, `read`, `paths`, `status`, `handoff`, `check`, `done`, `bluesurf guide` |
| bluesurf-sprint | `bluesurf sprint current note` |
| bluesurf-sprint-review | `bluesurf sprint previous review`, `bluesurf sprint N review` |
| bluesurf-mine | `bluesurf sprint current mine --json`, `bluesurf sprint all mine --json`, `bluesurf sprint list` |
| bluesurf-move | preview then `bluesurf ticket CODE move … --yes` |
| bluesurf-comment | preview then `bluesurf ticket CODE comment … --yes` |
| bluesurf-tag | preview then `bluesurf ticket CODE tag … --yes` |
| bluesurf-daily-report | `bluesurf daily-report fetch\|plan\|apply …` |
| functional-test | validation under workstore; `ticket CODE paths`; session: `bluesurf login` |

**Session block (all skills):** on auth failure, run `bluesurf login` (up to ~6 min), retry once.

**CWD:** run workstore commands from implementation repo root or pass `--cwd <repo>`.

**Doctor:** users must have `bluesurf` on PATH (`bluesurf repo doctor` checks).

---

## 11. `bluesurf repo init` / `project.toml` policy (locked)

- Write **only** keys that differ from global, plus **always** `project_code`.
- Always write **repo workstore** section when user picks in-repo storage.
- Do not duplicate entire global config into every repo.

---

## 12. `ticket.description` (v1)

| Value | `detail.md` body |
| --- | --- |
| `html` | Surf HTML as returned |
| `strip_html` | Plain text (tags removed; structure flattened) |
| `markdown` | Converted HTML → markdown (best-effort) |

Default: `html`.

---

## 13. Phased delivery

### Phase 0 — Spec (this document)

- ADR: workstore replaces `OBSIDIAN_*` for end users
- Skill text and templates reference this spec

### Phase 1a — Config + workstore resolver

- `resolveConfig({ cwd })`, `resolveWorkstore({ cwd })`
- Replace `.env` reads in client scripts with resolver (dev `.env` optional for clone)

### Phase 1b — CLI core

- `setup`, `init`, `doctor`, `login`, `config get`
- Example `config.toml` / `project.toml` writers

### Phase 1c — Client subcommands

- Canonical tree in §3; removed legacy commands in §3.2a; `pr-gates` for CI/Phase 3
- Global `--cwd`
- Personalization keys wired in code

### Phase 1d — Skills & templates

- All skills use `bluesurf`; workstore-neutral copy
- `AGENTS.md.template` updated

### Phase 2 — Publish

- `@bluepeople/bluesurf` on npm; `bluesurf upgrade`
- Dev repo `npm run *` → thin wrappers calling same entrypoint

### Phase 3 — Decommission

- User docs: no clone required for agents
- Optional: archive env var names with warnings

---

## 14. Out of scope v1

- Cursor Marketplace as install path
- Surf API “mark ticket done” from CLI
- Archive folder instead of delete (v2: `ticket.done.mode`)
- CLI enforcement of `move.require_preview`
- Syncing config across machines
- MCP config inside TOML

---

## 15. v2 personalization backlog

| Key | Purpose |
| --- | --- |
| `ticket.done.mode` | `delete` \| `keep` \| `archive` |
| `workstore.layout.validation` | Rename validation subfolder |
| `session.login_timeout_seconds` | Login window |
| `pull.max_attachment_mb` | Size cap |
| `daily_report.apply_requires_tty` | Safety on apply |
| `client.signalr_refresh` | Board hub after move |

---

## 16. Migration from today’s clone workflow

| Today | After CLI |
| --- | --- |
| `npm run setup` | `bluesurf setup` |
| `npm run login` | `bluesurf login` |
| `npm run ticket -- CODE` | `bluesurf ticket CODE` |
| `OBSIDIAN_VAULT` in `.env` | `[workstore]` in `config.toml` |
| Session in repo | `~/.local/share/bluesurf/session/` |

---

*Last updated from planning session 2026-11-20. Locked choices: `@bluepeople/bluesurf`, `--cwd` on workstore commands, description `html|strip_html|markdown`, move preview skill-only, init project.toml override-only.*

## Implementation status (2026-11-20)

Phases 1–2 are implemented in this repo: `bin/bluesurf.mjs`, config/workstore resolution, unified commands, skills updated to call `bluesurf`. Legacy `npm run` scripts delegate to the same CLI. Global config: `~/.config/bluesurf/config.toml`. Session: `~/.local/share/bluesurf/session/`. Dev clone `.env` still loads when `BLUESURF_SKIP_LEGACY_ENV` is unset. **Platforms:** [platform.md](platform.md).