---
last_reviewed: 2026-12-21
superseded_by: null
name: "bash-matcher-guardrails"
priority: 2
pack: "ai"
triggers:
  - "PreToolUse"
  - "PostToolUse"
  - "hook matcher"
  - "Bash matcher"
  - "git commit hook"
  - "wrangler deploy hook"
  - "pre-commit hook"
  - "claude hook"
  - "settings.json hook"
paths:
  - "~/.claude/settings.json"
  - "~/.claude/hooks/**"
  - ".claude/settings.json"
---

# Bash Matcher Guardrails

The June 18 incident used `PreCommit` as a Claude Code event. Start with the installed client's [hook reference](https://code.claude.com/docs/en/hooks) and confirm registration in `/hooks`.

## Select the tool and filter its arguments

- For `PreToolUse`, the matcher sees the tool name. Anchor the regular expression to select exactly Bash.
- On clients supporting handler `if`, use [permission syntax](https://code.claude.com/docs/en/permissions) there. The space before the wildcard marks a word boundary.
- This settings example prints a fixed diagnostic to stderr. It permits the command and provides no enforcement.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Bash$",
        "hooks": [
          {
            "type": "command",
            "if": "Bash(git commit *)",
            "command": "printf \"%s\\n\" \"commit observed\" >&2"
          }
        ]
      }
    ]
  }
}
```

## Verify behavior in isolation

- Use an isolated test project with a trusted configuration. Preserve existing hooks when integrating. Inspect debug events for matching and unrelated calls.
- In a disposable repository compare `git commit --dry-run` with `git status` and a read tool. Expect only the first to trigger this diagnostic. Check wrapper and compound commands separately.
- If the client lacks handler filtering, use a trusted script to parse stdin JSON and inspect `tool_input.command`. Never evaluate, replay or log raw command text. Test malformed input explicitly.
- For enforcement, use the documented blocking response and test both rejection and permission. A missed match leaves the command outside that guard.

## Scope

- Other clients and direct terminal calls can bypass Claude hooks. Check the actual invocation for deployment wrappers.
- [Git hooks](https://git-scm.com/docs/githooks) have separate names and semantics. Local pre-commit checks can be skipped with `--no-verify`. Verify required policy again at the protected boundary.
