---
description: Gate, install, and harden the Serena semantic-code MCP server for the current repo (Claude Code + fleet)
argument-hint: "[--user|--project] [--force] [--read-only]"
allowed-tools: Bash(uv:*), Bash(uvx:*), Bash(serena:*), Bash(claude:*), Bash(git:*), Bash(tokei:*), Bash(cloc:*), Read, Edit, Write
---

Wire [Serena](https://github.com/oraios/serena) — LSP-backed symbol-level code tools — into the current repo, with the size/language gate, security pin, Claude Code context, pre-index, hardened project config, and Opus-adherence hooks applied automatically. Doctrine: `rules/semantic-code-first.md` · full guide: `01-operating-system/semantic-code-navigation.md`.

**When to use** — before a large cross-file refactor / rename / reference audit on a structured, statically-typed codebase driven by Claude Code, Codex, or Gemini CLI.

**Inputs**

- `--user` — register for all projects (user scope). Default is `--project` (writes `.mcp.json` / local scope for this repo).
- `--force` — install even if the gate says net-negative (you accept the context tax).
- `--read-only` — analysis-only: write `read_only: true` + keep `execute_shell_command` excluded.

---

## Step 1 — Gate (skip install when Serena would hurt)

Decide go/no-go per `rules/semantic-code-first.md`. Do NOT install when any is true (unless `--force`):

```bash
# Repo size (LOC)
tokei --output json 2>/dev/null | python3 -c 'import sys,json;print(json.load(sys.stdin)["Total"]["code"])' \
  || cloc --quiet --json . 2>/dev/null | python3 -c 'import sys,json;print(json.load(sys.stdin)["SUM"]["code"])' \
  || git ls-files | xargs wc -l 2>/dev/null | tail -1
```

- **< ~20K LOC** → net-negative (fixed ~16–18K-token tool surface not amortized). Report + stop.
- **Primary language is Python/JS-heavy *and* small**, or repo is a one-line site build (skills 15/16), docs, or config → stop.
- **Client is Cursor** → redundant with Cursor's native index → stop.

On stop, print: `Serena skipped — <reason>. Native Grep/Read/Edit are faster + cheaper here. Re-run with --force to override.`

## Step 2 — Preflight

```bash
command -v uv >/dev/null || { echo "Install uv first: https://docs.astral.sh/uv/"; exit 1; }
claude --version   # require >= 1.0.52 (older builds don't load MCP server system prompts)
```

## Step 3 — Register the MCP server (pinned ≥ v1.7.0, context claude-code)

```bash
# Project scope (default) — writes .mcp.json, committable for the team
claude mcp add serena -- uvx --from "git+https://github.com/oraios/serena@v1.7.0" \
  serena start-mcp-server --context claude-code --project "$(pwd)"

# OR user scope (--user)
claude mcp add --scope user serena -- uvx --from "git+https://github.com/oraios/serena@v1.7.0" \
  serena start-mcp-server --context claude-code --project-from-cwd
```

- Pin the git tag (`@v1.7.0`) — never track `main` (`2.0.0.dev0`, unpatched surface) per `rules/supply-chain-integrity.md`.
- `--context claude-code` excludes the 6 tools Claude Code already has and prevents native-Edit denial on Serena-read files.

## Step 4 — Pre-index (kill the cold-start hang)

```bash
export MCP_TIMEOUT=60000
uvx --from "git+https://github.com/oraios/serena@v1.7.0" serena project index
```

## Step 5 — Write the hardened `.serena/project.yml`

Detect language; for TS/Node **exclude `node_modules`** (prevents the ~30GB monorepo memory blowup). Honor `--read-only`.

```yaml
# .serena/project.yml
language: typescript            # auto-detect: typescript | python | go | rust | java | csharp | php | cpp
ignore_all_files_in_gitignore: true
ignored_paths:
  - "node_modules"
  - "dist"
  - ".wrangler"
read_only: false                # true when --read-only
excluded_tools: []              # exclusions belong here or in the context, NOT global config (serena bug #378)
project_name: "<repo-name>"
```

## Step 6 — Gitignore the cache

```bash
grep -qxF '.serena/cache/' .gitignore 2>/dev/null || printf '\n# Serena symbol cache\n.serena/cache/\n' >> .gitignore
```

Commit `.serena/memories/` only if the onboarding notes are worth sharing; otherwise add it to `.gitignore` too.

## Step 7 — Fight Opus tool-adherence drift

Recent Opus ignores Serena's tools (Claude Code's ~16K-token native tool descriptions bias it). `CLAUDE.md` alone is insufficient — wire both:

```jsonc
// .claude/settings.json (merge into existing hooks)
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "serena-hooks remind --client=claude-code" }] },
      { "matcher": "mcp__serena__*", "hooks": [{ "type": "command", "command": "serena-hooks auto-approve --client=claude-code" }] }
    ],
    "SessionStart": [{ "matcher": "", "hooks": [{ "type": "command", "command": "serena-hooks activate --client=claude-code" }] }],
    "SessionEnd":   [{ "matcher": "", "hooks": [{ "type": "command", "command": "serena-hooks cleanup --client=claude-code" }] }]
  }
}
```

Tell the user: for heavy sessions, launch with `claude --system-prompt="$(serena prompts print-cc-system-prompt-override)"`.

## Step 8 — Verify

```bash
# Inside Claude Code:
#   /mcp                      → serena should be "connected"
#   then a smoke test: ask the agent to run get_symbols_overview on a known source file
```

Assert at least one `mcp__serena__*` tool resolves and `get_current_config` shows `context: claude-code`. If the LSP errors, confirm the language toolchain is installed (e.g. `gopls` for Go). Report connected tools + the active context.

---

## Register Serena in the fleet registry

After a successful user-scoped install, add Serena to `~/.claude/mcp-registry.json` (schema: `13-observability-and-growth/mcp-server-registry.md`) as a `supporting`-tier, `stdio`, secret-less server so it's healthchecked + drift-tracked like every other dependency.

## See

- `rules/semantic-code-first.md` — the escalation ladder + gates this command enforces.
- `01-operating-system/semantic-code-navigation.md` — tool surface, other clients, honest claims.
- `commands/audit-tool-surface.md` — run after install to confirm no tool-name collisions.
