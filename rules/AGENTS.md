# Global agent rules

Copies of the Cursor user rules in this directory, in the order Codex should load them. Install as `~/.codex/AGENTS.md`.

## No push until I say so

Never push code to a remote until the developer explicitly asks to push.

This includes `git push`, force-push, pushing tags, `git push --set-upstream`, and any command that publishes local commits (including `gh pr create` or similar flows that would push first).

Commits are allowed when asked. Opening a PR is allowed only if the branch is already on the remote, or the developer also explicitly asked to push.

Do not treat "create a PR", "share this", "I'm done", "ship it", or similar as permission to push.

## Surf Phase 3 slice commits

Cursor's built-in agent harness also injects git guidance ("only create commits when requested"). That harness text is not editable in Customize → User Rules.

When you are executing **bluesurf-ticket** Phase 3 per `bluesurf-tools` **phase-3-implement.md**, treat slice commits as part of the workflow:

- Create **one git commit per tdd vertical slice** (and post-review fixups) without waiting for a separate "please commit" each time, once `plan.md` is signed off and you are on the ticket's feature branch.
- Use conventional commit subjects ending with `({CODE})` and cite plan **Requirement** IDs in the body.
- This does **not** allow push, force-push, or PR flows that push — still follow **No push until I say so**.

For all other work (generic **implement**, one-off fixes, unrelated repos), commit only when I explicitly ask, unless another skill or my message in this chat says otherwise.

## Ask questions via the harness

When you need a decision from the developer, ask through the harness question UI — never as a list of questions left in the chat transcript.

In Cursor, use the AskQuestion tool; in Claude Code, use AskUserQuestion. Put the whole current frontier in one call (multiple questions allowed). Lead each question with your recommended option, and include Other so they can type a custom answer. Do not also paste the same questions as markdown in your message (no Q1/Q2 blocks, no "which do you prefer?" lists).

This overrides grilling's in-chat question format. Keep grilling's rounds and recommended answers; only the delivery changes: harness form, then wait.

Do not ask the user for facts you can look up. If the harness question tool is unavailable on this platform, say so in one sentence and then ask in chat.

## Matt Pocock skill router

Classify every coding request and follow the matching skill without waiting for a slash command. Read `~/.agents/skills/<name>/SKILL.md` (same files also live under `~/.claude/skills/`) and follow it. If I name or attach a skill, that wins.

Routing:

- `/bluesurf-ticket`, pull a Surf ticket, or `PRY-XXX` (project key + number) into the workstore → `bluesurf-ticket`
- Mark a pulled Surf ticket done → `bluesurf-ticket` (complete branch). The implementation repo AGENTS.md **Ticket done** section is the gate list; commit and push is ordinary git unless that section lists it.
- `/bluesurf-sprint`, sprint note, or current sprint from Surf → `bluesurf-sprint`
- `/bluesurf-sprint-review`, sprint review, review last sprint, or how did last sprint go → `bluesurf-sprint-review`
- `/bluesurf-mine`, my tickets, or what's assigned to me in Surf → `bluesurf-mine`
- `/bluesurf-move`, move a ticket's board status, mark done on a column, or "I finished …" on Surf → `bluesurf-move`
- `/bluesurf-comment`, post or publish a comment on a Surf ticket → `bluesurf-comment`
- `/bluesurf-tag`, add or remove tags on a Surf ticket → `bluesurf-tag`
- `/bluesurf-daily-report`, capture or log hours, daily report, or report time on Surf → `bluesurf-daily-report`
- After `bluesurf repo init`, complete Surf setup, fill `AGENTS.md` `FILL` cells, or `bluesurf repo doctor` warnings → `bluesurf-project-setup`
- New/fuzzy feature or idea in a repo → `grill-with-docs`
- Idea with no working repo → `grill-me`
- Too big or foggy for one session → `wayfinder` (decisions only; then `to-spec`)
- Inbox of bugs/requests I did not write → `triage`, then `implement`
- Something broken, flaky, throwing, or slow → `diagnosing-bugs`
- "just do this", "don't grill", or a one-file obvious fix → `implement` and use `tdd`
- Review this branch/PR/diff → `code-review`
- Functional or acceptance testing after implementation, or Surf ticket post-review → `functional-test`
- In-progress merge/rebase conflict → `resolving-merge-conflicts`
- Human-only setup (secrets, CI, dashboards) → `wizard`
- "that didn't land" / wait-what → `wait-what`
- Need facts from primary sources → `research`
- Need a throwaway answer to a design question → `prototype` (handoff out and back if it needs its own directory)

Main flow after grilling: if a question needs a runnable answer, `prototype` (with `handoff`). If multi-session, `to-spec` then `to-tickets`, then `implement` each ticket in a fresh chat. If single-session, `implement` here. `implement` drives `tdd`, then `code-review`; commit when I asked, except **bluesurf-ticket** Phase 3 follows **phase-3-implement.md** slice commits (section **Surf Phase 3 slice commits** above). Never push unless I explicitly asked to push.

Matt Pocock skills are immutable — do not edit them. On a pulled Surf ticket, `bluesurf-ticket` runs Phase 3 (`phase-3-implement.md`: slice commits, code-review). On Cursor: Task `surf-phase3-verify` `full` before review; `surf-phase3-gate` (PASS) after review. Then in the **same turn** Phase 4 `functional-test`, then Phase 5 PR when asked. Say **Phase 3 complete** / **Phase 4 complete** — not ticket finished until **Ticket done** gates and `bluesurf ticket <CODE> done`.

Keep grill → spec → tickets in one chat. For `bluesurf-ticket`: one chat through Phase 4; do not open a new chat between Phase 3 review and `functional-test`.

Underneath: use `domain-modeling` when terminology, `CONTEXT.md`, or ADRs come up; use `codebase-design` when shaping a module, seam, or testable interface.

Do not run `setup-matt-pocock-skills` unless I name a repo and ask. If a skill needs a tracker and the repo has no `docs/agents/issue-tracker.md`, say so and default to local markdown under `.scratch/` rather than inventing GitHub issues.
