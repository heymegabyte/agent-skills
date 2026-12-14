---
name: session-recap
description: "Summarize recent CHANGELOG.md entries for context restoration. Parses the canonical heading shape `## YYYY-MM-DD — pass-N — summary`. Filters: last N (default 10), YYYY-MM date prefix, or \"today\". Supports --json for machine-readable output."
argument-hint: "[filter] [--json]"
user-invocable: true
---

<!-- <SUBAGENT-STOP>: skip this skill when running inside a subagent. Meta-skills must not leak into spawned subagent contexts. Source: obra/superpowers `using-superpowers` skill. -->
<SUBAGENT-STOP/>

# /session-recap

Read recent entries from the current project's changelog. Requires Bash and Python 3.9 or newer.

## What it does

- Reads `CHANGELOG.md` at the Git root or in the working directory outside Git. Set `CHANGELOG` to select another file relative to the working directory.
- Matches dated level-two headings in document order, including `## [Unreleased] — YYYY-MM-DD — title`. Plain dated titles have an empty `pass_id`.
- Ignores fenced examples. Shows up to five nonblank prose lines, skipping horizontal separators.
- Accepts one filter. Use a count (default 10), `YYYY-MM`, `YYYY-MM-DD` or `today` in UTC. Invalid filters exit with status 2.
- Use `--json` for source metadata, entries and the number returned. Errors go to stderr.

## Invocation

```bash
bash ~/.agentskills/bin/session-recap.sh             # last 10
bash ~/.agentskills/bin/session-recap.sh 20          # last 20
bash ~/.agentskills/bin/session-recap.sh 2026-06     # all June 2026
bash ~/.agentskills/bin/session-recap.sh today       # UTC today
bash ~/.agentskills/bin/session-recap.sh today --json | jq
```

## Output (human mode)

```
━━━ ## 2026-06-09 — pass-33 — verification-loop self-application + bin/session-recap.sh

  ### Closes both pass-32 Recs
  - **`rules/verification-loop.md` § Self-application** (new) ...
  - **`bin/session-recap.sh`** (new) — context-restoration helper:
  ...

  total: 1 entry
```

## Output (--json mode)

```json
{
  "meta": {"repo": "/project", "generated_at": "2026-06-09T12:00:00Z", "git_sha": "abc1234", "filter": "1"},
  "entries": [
    {
      "date": "2026-06-09",
      "pass_id": "pass-33",
      "summary": "verification-loop self-application + bin/session-recap.sh",
      "body_preview": ["### Closes both pass-32 Recs", "...", "...", "...", "..."]
    }
  ],
  "total": 1
}
```

## When to invoke

- New Claude Code session on this repo → run first to get context.
- Brian asks "what did we do today?" → instant grok.
- Agent handoff → JSON output feeds the next agent's context.
- Long pause between sessions → date-range filter shows the gap.

## See

- `bin/session-recap.sh` — implementation
- `rules/verification-loop.md` § Self-application — companion pattern for skill repos
- CHANGELOG.md — source of truth
