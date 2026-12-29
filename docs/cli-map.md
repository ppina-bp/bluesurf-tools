# Bluesurf CLI — canonical tree

Single-page map for humans and agents. Authoritative flags and config: [cli-spec.md](cli-spec.md).

## Canonical tree

```text
bluesurf
├── setup | login | upgrade [--with-matt]
├── config get <dot.key>
├── pr-gates [--cwd] [--base origin/dev] [--mode full|fast] [--skip-verify] [--json]
├── mcp
├── guide <id> | guide --list
├── repo init | paths | doctor
├── ticket <CODE> pull|read|paths|status|handoff|check|done|move|comment|tag
├── sprint [current|previous|<N>|all] list|note|mine|review   # bare `sprint` → current note
└── daily-report fetch|plan|apply <YYYY-MM-DD>
```

**Global flags:** `--cwd`, `--project`, `--json`, `--yes`, `--all`, `--headed`.

## Removed commands (not accepted)

These former top-level forms return `Unknown command`. Use the canonical column instead:

| Removed | Use instead |
| --- | --- |
| `bluesurf init` | `bluesurf repo init` |
| `bluesurf ticket <CODE>` (no verb) | `bluesurf ticket <CODE> pull` |
| `bluesurf ticket-done <CODE>` | `bluesurf ticket <CODE> done` |
| `bluesurf mine` | `bluesurf sprint all mine` |
| `bluesurf sprint-review` | `bluesurf sprint previous review` or `bluesurf sprint <N> review` |
| `bluesurf move\|comment\|tag <CODE> …` | `bluesurf ticket <CODE> move\|comment\|tag …` |
| `bluesurf agents phase <id>` | `bluesurf guide <id>` |

## Skills → CLI (canonical)

| Skill | CLI |
| --- | --- |
| bluesurf-ticket | `repo doctor`, `ticket <CODE> pull|read|paths|status|handoff|check|done`, `guide` |
| bluesurf-sprint | `sprint` or `sprint current note` |
| bluesurf-sprint-review | `sprint previous review`, `sprint <N> review` |
| bluesurf-mine | `sprint current mine --json`, `sprint all mine --json`, `sprint list` |
| bluesurf-move | `ticket <CODE> move` (preview, then `--yes`) |
| bluesurf-comment / tag | `ticket <CODE> comment|tag` (preview, then `--yes`) |
| bluesurf-daily-report | `daily-report fetch|plan|apply` |

**MCP:** query-only reads — see [mcp-spec.md](mcp-spec.md). Mutations and workstore writes stay on the CLI.