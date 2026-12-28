# Bluesurf CLI — specification (v1)

Global command: **`bluesurf`** (`npm i -g @bluepeople/bluesurf`).

This document is the single source of truth for setup, init, workstore, configuration, skills invocation, and phased delivery. It supersedes scattered notes in README for end-user install once the CLI ships.

---

## 1. Goals

| Goal | Approach |
| --- | --- |
| Unopinionated storage | **Workstore** — any directory (Obsidian vault, plain folder, XDG per project, or repo-local) |
| One install path | Global npm package; session/state under XDG |
| Per implementation repo | `bluesurf init` → `AGENTS.md`, `.surf/project.toml`, project `.cursor/rules` |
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

### 3.1 Lifecycle

| Command | Purpose |
| --- | --- |
| `bluesurf setup` | Interactive wizard: harnesses, Matt Pocock skills, Blue Surf skill links, rules, workstore, personalization defaults, login if no session |
| `bluesurf init` | Implementation repo: `AGENTS.md`, `.surf/project.toml`, `.cursor/rules`, optional repo workstore + `.gitignore`; prints **`bluesurf-project-setup`** next step |
| `bluesurf doctor [--cwd path] [--json]` | Config, PATH, workstore, session, **AGENTS.md** when project resolves, Phase 3 `FILL` warnings, Node/MCP warnings; see [agents/phase-0-ready.md](agents/phase-0-ready.md) |
| `bluesurf paths [--ticket CODE] [--cwd path] [--json]` | Resolved workstore layout and absolute ticket paths (`exists` flags when `--ticket`); **no session** required |
| `bluesurf agents phase <id>` | Print bundled phase doc or `plan-template` markdown on stdout (no `--json`) |
| `bluesurf ticket read <CODE> <detail\|plan\|pull\|implementation-log> [--cwd path] [--json]` | Print workstore file bytes on stdout; missing files exit 1 with `{ ok: false, error, path }` when `--json` |
| `bluesurf pr-gates [--cwd path] [--base origin/dev] [--mode full\|fast] [--skip-verify] [--json]` | PR/CI: `(CODE)` commit suffixes since merge-base + run Verify commands parsed from **AGENTS.md** |
| `bluesurf upgrade` | `npm update -g @bluepeople/bluesurf`, relink bundled skills, refresh managed rule sections (no Matt Pocock unless `--with-matt`) |
| `bluesurf config get <dot.key>` | Print merged value (optional cwd) for agents |
| `bluesurf mcp` | stdio MCP server (query-only tools; see [mcp-spec.md](mcp-spec.md)) |
| `bluesurf --version` | CLI + bundled skills version |

### 3.2 Session & Surf client

| Command | Notes |
| --- | --- |
| `bluesurf login` | Headed SSO; writes session under `~/.local/share/bluesurf/session/` |
| `bluesurf ticket <CODE> [--json]` | Pull ticket into workstore; writes `detail.md` + `pull.json`; honors `--cwd`; `CODE` prefix must match `project_code` |
| `bluesurf ticket-done <CODE>` | After gates (skill); honors `ticket.done.delete_folder` |
| `bluesurf sprint` | Current sprint note |
| `bluesurf sprint-review [--sprint N]` | Previous or named sprint |
| `bluesurf mine [--json] [--all]` | List assigned tickets |
| `bluesurf move <CODE> <status> [--yes]` | Preview unless `--yes` (skill must preview first); prefix must match `project_code` |
| `bluesurf comment <CODE> [message] [--body-file path] [--attach path]… [--attach-validation-dir path] [--yes] [--json]` | Preview or publish comment; plain text → `<p>` HTML; attachments images/video (max 10×25MB); `--body-file` may be `surf-comment-draft.md` with YAML `attach_paths`; prefix must match |
| `bluesurf tag <CODE> --add TAG [--add …] [--remove TAG] [--yes] [--json]` | Add/remove project tags; preview unless `--yes`; prefix must match |
| `bluesurf daily-report fetch\|plan\|apply <date> [--json] [--ticket CODE:hours]` | Daily report flow |

**`--cwd <path>`** (v1): all workstore-aware commands resolve `project.toml` from this directory (default: `process.cwd()`).

Flags (non-exhaustive):

- `--project <code>` — override `[surf].project_code` for one invocation
- `--json` — machine-readable output where supported

Wizard flags skip that question even in a terminal. `setup` and `init` are the only commands that prompt. Agent commands stay flags and `--json`.

`bluesurf setup` flags, beside `--cursor`, `--codex`, `--claude`, and `--all`:

- `--workstore path|local` — `repo` is rejected; that choice is `bluesurf init --in-repo`
- `--workstore-root <path>` — not valid with `--workstore local`
- `--tickets-dir <name>`, `--sprints-dir <name>`
- `--delete-folder` / `--no-delete-folder`
- `--download-attachments` / `--no-download-attachments`
- `--after-pull ask|grill|implement`

A harness flag adds to the saved list. `--all` enables Cursor, Codex, and Claude Code. Only the terminal multiselect can remove a harness.

`bluesurf init` flags: `--cwd <path>`, `--project <code>`, `--in-repo`, `--tracked` / `--no-tracked` (`--tracked` requires `--in-repo`).

Contradictory flags exit before any prompt or write. Resolution order for an answer that was not flagged: process environment (`OBSIDIAN_VAULT`, `BLUESURF_WORKSTORE_ROOT`, `BLUESURF_WORKSTORE_KIND`), then the existing config file. The clone `.env` does not answer the wizard.

---

## 4. Workstore backends

| `kind` | Set where | Resolved root |
| --- | --- | --- |
| `path` | setup → global; override in project.toml | `<absolute-root>/<project_code>/` (shared vault; per-Surf-project slice) |
| `local` | setup default; override per repo | `~/.local/share/bluesurf/workstore/<project_code>/` |
| `repo` | **`bluesurf init` default**; override in project.toml | `<repo_root>/<workstore.root>` e.g. `.bluesurf/` |

**Precedence:** merge config for `cwd` (or `--cwd`):

1. `.surf/project.toml` `[workstore]` and other sections
2. `~/.config/bluesurf/config.toml`
3. Built-in defaults

**Project context (workstore commands):** When `cwd` is inside a **git worktree**, `.surf/project.toml` must live at the **git repository root** (not a nested package). Workstore-aware commands require it; `--project` / `BLUESURF_PROJECT` are ignored in git. Outside git, walk up for `project.toml` or use `--project` / env. **`bluesurf login`** and **`bluesurf doctor`** load global config without requiring init.

**Path layout migration:** Older flat vaults (`Tickets/CODE` directly under the vault root) are not read automatically. Move notes to `<vault>/<project_code>/Tickets/CODE/` once per Surf project code.

**Phase 1 pull manifest:** On success, `Tickets/{CODE}/pull.json` (`schema_version` 1) records `note_path` / `manifest_path`, nested **`paths`** (workstore + ticket absolute paths), Surf status/sprint, `next_step` routing, `plan_stale` when `plan.md` already exists, and `warnings` (e.g. `validation_dir_present`, `plan_stale`). With `--json`, the same document is printed on stdout; failures print `{ ok: false, error }`. **`bluesurf paths --json`** returns the same resolution without pulling (optional `--ticket`). Phase 2 plan: [agents/phase-2-plan.md](agents/phase-2-plan.md). Pull: [agents/phase-1-pull.md](agents/phase-1-pull.md).

**Agents:** never Glob or ripgrep for Obsidian vault names or `phase-*-plan.md` under home — use `bluesurf paths`, `bluesurf agents phase`, and `bluesurf ticket read`.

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
| `ticket.bugs_detected_tag` | string | `Bugs Detected` | Skip grill; implement from comments |
| `ticket.after_pull` | enum | `ask` | `ask` \| `grill` \| `implement` when not bugs-detected |
| `ticket.commit_subject_prefix` | bool | `true` | Skill expects `(CODE)` in commit subjects |
| `ticket.description` | enum | `html` | `html` \| `strip_html` \| `markdown` in `detail.md` |
| `ticket.comment.on_handoff` | enum | `ask` | Phase 5 deliver: `ask` \| `publish` \| `skip` Surf acceptance comment |
| `ticket.done.delete_folder` | bool | `true` | `ticket-done` removes ticket dir when true |
| `pull.download_attachments` | bool | `true` | Download attachment bytes on pull |

### 5.5 Sprint, mine, move, daily report

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `sprint.sort` | enum | `priority` | `priority` \| `code` \| `status` |
| `mine.include_done` | bool | `false` | Default for `bluesurf mine` without `--all` |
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

| Scenario | `ticket-done` with delete | `detail.md` path |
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

Does **not** set `workstore.kind = "repo"` — that is **`bluesurf init`**.

---

## 8. `bluesurf init` wizard (order)

1. Confirm the git toplevel. `--cwd` skips this and uses the path given. With no terminal, init proceeds only when the current directory is that toplevel; otherwise it exits and names `--cwd`. Answering no exits and names `--cwd`.
2. `project_code` (required; no default — enter the Surf small code, or `bluesurf init --project <CODE>`)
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
bluesurf ticket-done CODE [--cwd repo]
        │
        ├─ ticket.done.delete_folder = true  ──► remove Tickets/CODE/
        └─ ticket.done.delete_folder = false ──► exit 0, message: workstore kept
```

**AGENTS.md** still lists PR/CI/push gates. It does **not** need a row for “delete folder”; that is **config only**.

---

## 10. Skills → CLI (mandatory wording)

| Skill | Commands |
| --- | --- |
| bluesurf-ticket | `bluesurf ticket CODE`, `bluesurf login`, `bluesurf ticket-done CODE` |
| bluesurf-sprint | `bluesurf sprint` |
| bluesurf-sprint-review | `bluesurf sprint-review`, `bluesurf sprint-review --sprint N` |
| bluesurf-mine | `bluesurf mine --json`, `--all` if needed |
| bluesurf-move | preview without `--yes`, then `bluesurf move … --yes` |
| bluesurf-comment | preview without `--yes`, then `bluesurf comment … --yes` |
| bluesurf-tag | preview without `--yes`, then `bluesurf tag … --yes` |
| bluesurf-daily-report | `bluesurf daily-report fetch\|plan\|apply …` |
| functional-test | validation under workstore; session: `bluesurf login` |

**Session block (all skills):** on auth failure, run `bluesurf login` (up to ~6 min), retry once.

**CWD:** run workstore commands from implementation repo root or pass `--cwd <repo>`.

**Doctor:** users must have `bluesurf` on PATH (`bluesurf doctor` checks).

---

## 11. `bluesurf init` / `project.toml` policy (locked)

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

- `ticket`, `ticket-done` (with `delete_folder`), `sprint`, `sprint-review`, `mine`, `move`, `comment`, `tag`, `daily-report`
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