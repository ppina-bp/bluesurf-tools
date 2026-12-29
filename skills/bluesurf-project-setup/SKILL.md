---
name: bluesurf-project-setup
description: >-
  After bluesurf repo init, explore an implementation repo and fill AGENTS.md (Verify,
  fast Verify, Flaky tests, Functional testing, Ticket done, PR target) via harness
  grilling until bluesurf repo doctor has no Phase 3 FILL blockers. Use for complete Surf
  setup, post-init AGENTS, or doctor FILL warnings.
---

Prompt-driven skill (like **setup-matt-pocock-skills**), scoped to **Surf + this repo’s AGENTS.md**. Do not edit Matt Pocock skills or bluesurf-tools itself.

**Template:** `bluesurf guide plan-template` is for `plan.md`; for **AGENTS.md** use the bundled `templates/AGENTS.md.template` from the installed `@bluepeople/bluesurf` package (same content `bluesurf repo init` copied).

**Harness:** decisions use **AskQuestion** / **AskUserQuestion** — not chat polls. Content structure follows **grilling** (frontier rounds, recommended answers).

**Commits:** edit `AGENTS.md` in the implementation repo only when the human confirms each section; do **not** commit unless they ask.

## When to run

- Immediately after **`bluesurf repo init`** in a repo (AGENTS.md is mostly `FILL`)
- When **`bluesurf repo doctor --cwd <repo> --json`** reports `AGENTS.md` issues/warnings about `FILL` or missing Verify sections
- When the human asks to “complete Surf setup” or “fill AGENTS for tickets”

Stop and send them to **`bluesurf repo init`** if `.surf/project.toml` or `AGENTS.md` is missing.

## 1. Explore (you do this — not the human)

From the **implementation repo root** (`--cwd` if the shell is elsewhere):

| Source | What to learn |
| --- | --- |
| `package.json` / `go.mod` / `Cargo.toml` / Makefile | install, dev, lint, test, typecheck scripts |
| `.github/workflows`, `.gitlab-ci.yml` | CI jobs that must stay green |
| `README.md`, existing `AGENTS.md` / `CLAUDE.md` | commands already documented |
| `CONTEXT.md` or `docs/` | link from AGENTS intro if present — do not duplicate a full glossary here |
| `git remote -v` | PR target host (GitHub vs Origin); default branch name |

Run **`bluesurf repo doctor --cwd <repo> --json`** once at start; note `AGENTS.md` lines in `checks.issues` / `checks.warnings`.

## 2. Present gaps

Summarize what is filled vs still `FILL` in **AGENTS.md**. List the sections you will tackle in order:

1. **Monorepo** (if not single-package `.`)
2. **Commands**
3. **Verify (CI and local gates)** + **Verify — fast (per slice)**
4. **Flaky tests**
5. **Functional testing (agents)** + **Fixtures** (if the app has a UI)
6. **Ticket done** table
7. **PR / deliver** (target branch, forge CLI)

Skip sections that do not apply (e.g. no browser → minimal Functional testing with `—` and explain in chat).

## 3. Grill by section (harness)

One **AskQuestion** round per frontier. Lead with your recommended commands copied from exploration. **Yes** on a question should mean accepting your recommendation.

Do not ask the human for facts you can read from the repo (script names, CI YAML, default branch).

**Verify:** mirror CI or the strictest local `pnpm`/`npm` script combo. **Fast Verify:** 2–4 commands run after every Surf slice (lint, typecheck, targeted test if obvious).

**Functional testing:** Base URL + health check from README or dev script port; env var **names** only for test auth.

**Ticket done:** replace every `FILL` cell with realistic booleans/strings for *this* team (PR on remote, design review, etc.). If unknown, recommend conservative defaults and label “confirm with team” in chat — still replace `FILL` so **`bluesurf ticket <CODE> done`** is not blocked later.

**PR target:** `origin/dev` or whatever `git symbolic-ref` / README says; note `gh` vs `origin` CLI per repo host.

## 4. Write AGENTS.md

Update **in place** — preserve unrelated sections and comments. Only remove `FILL` when the value is decided.

Optional: one-line pointer under the title to `CONTEXT.md` when it exists. Do not run **setup-matt-pocock-skills** unless the human asks.

## 5. Done

Run **`bluesurf repo doctor --cwd <repo> --json`** again. Exit when:

- `ok: true` **or** no `checks.issues` mentioning `AGENTS.md` / `FILL`
- `checks.warnings` about Verify — fast or Flaky are acceptable if the human explicitly deferred them — say what is still weak

Paste the doctor JSON summary in chat. Remind: **`bluesurf ticket <CODE> pull`** is safe once Phase 2/3 blockers are gone.

Do not run **`bluesurf ticket`** yourself unless the human asks to pull a ticket after setup.