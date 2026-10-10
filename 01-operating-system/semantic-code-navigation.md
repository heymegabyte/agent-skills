---
name: "Semantic Code Navigation (Serena)"
version: "1.0.0"
updated: "2026-10-09"
description: "LSP-backed symbol-level retrieval/editing via the Serena MCP server — the agent's IDE for large codebases. When to escalate grep → ast-grep → Serena, exact per-client setup (Claude Code context claude-code + Opus-adherence hooks), the .serena/project.yml template that avoids monorepo memory blowups, and the security + GPL gates. Conditional tool: net-negative on small/greenfield/site builds and inside Cursor."
always-load: false
---

# Semantic Code Navigation (Serena)

[Serena](https://github.com/oraios/serena) (oraios/serena) is an MCP server that launches real Language Server Protocol (LSP) servers and exposes **symbol-level** retrieval and editing as tools — "the IDE for your agent." The agent reads a function body instead of a whole file, lists every true reference instead of grepping, and renames a symbol across the repo in one atomic call. This is `[[context-engineering]]` JIT retrieval at the symbol level — fewer tokens on large codebases, fewer brittle text edits.

**It is a conditional power-tool, not a default.** It earns its context cost only on large, structured codebases with an agent that lacks a native index. Read the decision table before reaching for it.

## When to use it — and when it hurts

| Reach for Serena | Skip Serena (native tools win) |
|---|---|
| Large, structured repos (~>20K LOC) | Small / greenfield (<~20K LOC) — fixed ~16–18K-token tool surface isn't amortized; you hit context limits *faster* |
| Statically-typed langs — TS/JS, Go, Rust, Java, C#, PHP, C/C++ | Python/JS-heavy *small* projects — LSP results are "less precise" for dynamic langs |
| Cross-file rename / find-all-references / safe refactor | Tiny text edits, prose, config, data munging (non-code = dead weight) |
| Agents with **no native index** — Claude Code, Codex, Gemini CLI | **Inside Cursor** — redundant with Cursor's embeddings index |
| Monorepo dependency jumps, blast-radius reads | Unsupported / experimental languages (validate the LSP first) |

Rule of thumb: the semantic edge is proportional to LSP quality and repo size. Below ~20K LOC, native `Grep`/`Read`/`Edit` are faster, cheaper, and zero-setup.

## The escalation ladder (cheapest tool that answers the question)

- **Lexical** — ripgrep / native `Grep`. Literal strings, zero setup, instant. Default for "where is this text."
- **Structural** — ast-grep (structural search). Shape-aware find/replace ("async fns with no try/catch"), ~10–50ms, deterministic. Default for pattern refactors.
- **Semantic** — Serena LSP. Compiler-accurate symbols/references/renames across files. Reach here only when shape-matching can't resolve the symbol.
- **Associative** — embeddings (Cursor/Vectorize). Fuzzy "where do we handle auth?" discovery.

Escalate only as needed. ast-grep validates a pattern → Serena performs the semantic rename is a common pairing.

## Tool surface (LSP backend)

- **Semantic retrieval** — `get_symbols_overview` (file outline), `find_symbol`, `find_referencing_symbols`, `find_declaration`, `find_implementations`, `get_diagnostics_for_file` / `get_diagnostics_for_symbol`.
- **Symbolic editing** — `replace_symbol_body`, `insert_after_symbol`, `insert_before_symbol`, `rename_symbol` (whole-repo; only `rename` is LSP-portable — `move`/`inline` need the paid JetBrains backend).
- **Search / text edit** — `search_for_pattern` (excluded under `claude-code` → use native Grep), `replace_content`, `replace_in_files`.
- **Memory** — `write_memory` / `read_memory` / `list_memories` / `delete_memory` / `edit_memory` (Markdown in `.serena/memories/`).
- **Meta-cognition** — `think_about_collected_information`, `think_about_task_adherence`, `think_about_whether_you_are_done`.
- **Session / project** — `activate_project`, `switch_modes`, `get_current_config`, `onboarding`, `check_onboarding_performed`.
- **Overlapping IO/discovery tools** (`read_file`, `create_text_file`, `list_dir`, `find_file`, `search_for_pattern`, `execute_shell_command` — all 6) are **auto-excluded by the `claude-code` context** — see setup.

Full, version-pinned list: [tools doc](https://oraios.github.io/serena/01-about/035_tools.html). Tool names churn across releases — re-verify at your pinned version.

## Setup — Claude Code (primary client)

Prereq: install `uv` (Astral). Serena runs via `uvx` (zero-install, always latest) or after `uv tool install -p 3.13 serena-agent`.

```bash
# Project-scoped (this repo). --context claude-code excludes the 6 tools Claude Code already has.
claude mcp add serena -- uvx --from git+https://github.com/oraios/serena \
  serena start-mcp-server --context claude-code --project "$(pwd)"

# User-scoped (all projects)
claude mcp add --scope user serena -- uvx --from git+https://github.com/oraios/serena \
  serena start-mcp-server --context claude-code --project-from-cwd

# Warm the LSP so the first find_symbol isn't a cold-start hang
uvx --from git+https://github.com/oraios/serena serena project index
```

- **Context is `claude-code`** — NOT `ide-assistant` (deprecated → generic `ide`). The `claude-code` context removes the 6 IO tools that duplicate Claude Code, and forbids native `Edit` on Serena-read files (native Edit *denies* edits to files it didn't Read).
- **Claude Code ≥ v1.0.52** required (earlier builds never load the server's system prompt).
- **Cold-start** — set `MCP_TIMEOUT=60000` for slow LSPs (Java, large repos); pre-index as above.

### Opus ignores Serena's tools without this (2026)

Claude Code's built-in tool descriptions (~16K tokens) bias recent Opus hard toward native tools. `CLAUDE.md` guidance alone is insufficient. Two shipped mitigations:

```bash
# (a) Launch with Serena's system-prompt override
claude --system-prompt="$(serena prompts print-cc-system-prompt-override)"
```

```jsonc
// (b) .claude/settings.json — remind on every tool call, auto-approve Serena's own tools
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

Run `/serena-setup` (see `commands/serena-setup.md`) to apply all of the above — version pin, context, pre-index, hooks, and the hardened `.serena/project.yml` — in one step.

## Setup — other clients (32-tool fleet)

Same launch command; pick the context. Dedicated contexts exist for a few clients; everything else uses generic `ide`.

| Client | Config | `--context` |
|---|---|---|
| Cursor | `.cursor/mcp.json` (`mcpServers`) | `ide` |
| Cline | `cline_mcp_settings.json` (UI) | `ide` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | `ide` |
| Continue | `~/.continue/config.yaml` (agent mode) | `ide` |
| Goose | `~/.config/goose/config.yaml` (`extensions`, keys `cmd`/`args`) | `ide` |
| Roo / Kilo | `.roo/mcp.json` · `.kilocode/mcp.json` | `ide` |
| OpenHands | `config.toml [mcp]` | `ide` |
| Amazon Q | `.amazonq/mcp.json` or `q mcp add` | `ide` |
| JetBrains Junie | `.junie/mcp/mcp.json` | `junie` |
| Trae | `.trae/mcp.json` (attach to an Agent) | `ide` |
| Zed | `settings.json` — key is **`context_servers`** | `ide` |
| VS Code (Copilot) | `.vscode/mcp.json` | `vscode` |
| Gemini CLI | `~/.gemini/settings.json` (JSON) or `gemini mcp add` | `ide` |
| Codex | `~/.codex/config.toml` — `[mcp_servers.serena]` (TOML) | `codex` |
| OpenCode | `opencode.json` (`mcp` key) | `ide` |

- **Aider has no native MCP** (2026) — use the `mcpm-aider` bridge or AiderDesk; ignore fabricated `--mcp-server` flags.
- Windows: run Serena under WSL2 (npm PATH / stale-process-tree issues are the pain epicenter).

## `.serena/project.yml` — hardened template

First activation scaffolds `.serena/` in the repo. For a TS/Node repo, **exclude `node_modules`** or the TS language server indexes it and memory balloons (observed ~30GB freezes on large monorepos):

```yaml
# .serena/project.yml
language: typescript
ignore_all_files_in_gitignore: true      # keeps node_modules, dist, .wrangler out of the index
ignored_paths:
  - "node_modules"
  - "dist"
  - ".wrangler"
read_only: false                          # set true for analysis-only sessions (disables all edit tools)
excluded_tools: []                         # apply exclusions HERE or via context, NOT global config (bug #378)
project_name: "my_project"
```

- `.serena/cache/` (symbol cache) → **gitignore it**. `.serena/memories/` (Markdown project knowledge) → commit if useful to the team, else gitignore.

## Security — non-negotiable

- **Pin ≥ v1.7.0.** ≤1.6.1 has a critical SSTI→RCE (GHSA-pp25-4cg4-qcr9): a malicious `.serena/project.yml` in a repo executes code on activation. Per `[[supply-chain-integrity]]`, pin a release or commit — never track `main` (`2.0.0.dev0`, no stable tag).
- **Never aim Serena at an untrusted repo.** Open path-traversal (#2144, unpatched as of Oct 2026): file tools follow symlinks outside the project root.
- **Localhost only.** Dashboard binds `127.0.0.1:24282`; the HTTP transport default was `0.0.0.0` before v1.0.0 (CVE-2026-38924). Never expose either port. In Docker, publish only `-p 127.0.0.1:24282:24282`.
- **`execute_shell_command` runs arbitrary shell** — the `claude-code` context already excludes it; keep it excluded, or use `read_only: true`, unless you explicitly need builds/tests through Serena.
- Treat Serena as a **supporting-tier dependency** per `[[vendor-risk-tiering]]`: no product code depends on it; it is a dev-time accelerator only.

## Licensing — do NOT bundle

The combined `serena-agent` package is **GPL-3.0-or-later** (only the `SolidLSP` sub-component is MIT; **PyPI metadata incorrectly reports "MIT"** — read the repo LICENSE, not the metadata).

- **OK** — talk to Serena as an external MCP *process* (what every setup above does). No copyleft reach into your code.
- **NOT OK** — importing/bundling Serena into the shipped plugin, a forged MCP server (`mcp-servers/*`), or any product. GPL reciprocity would apply to the combined work. Per `[[19-mcp-authoring]]`, author your own MIT/proprietary servers; reference Serena, never vendor it.

## Honest claims

- Serena publishes **no SWE-bench / controlled benchmark**. Community token-savings figures ("~70%", "74–83%") are marketing or belong to a *different* project (Code-Index-MCP) — **do not attribute them to Serena** (see `[[slop-detection]]`, `_kernel/standards.md#ailen` banned unsourced authority).
- Defensible framing: "designed to cut tokens and misfires on large, structured codebases; real-world savings vary and are unmeasured by public benchmark." Anecdotal reports cite 2–5× context reduction on repos >20K lines — cite them as anecdote, not fact.

## Ownership

- **Owns** — when to escalate to semantic tooling, Serena setup per client, the hardened project config, security/license gates, honest-claims framing.
- **Cross-refs** — `[[context-engineering]]` (JIT retrieval), `[[output-compression]]` (token reduction), `[[semantic-code-first]]` (the doctrinal gate), `commands/serena-setup.md` (one-step install).

## See

- `[[semantic-code-first]]` — the rule: when the escalation ladder is mandatory.
- `13-observability-and-growth/mcp-server-registry.md` — Serena registered + healthchecked like any MCP dependency.
- `05-architecture-and-stack/mcp-and-cloud-integrations.md` — dev-time MCP fleet.
- `[[supply-chain-integrity]]` · `[[vendor-risk-tiering]]` · `[[mcp-server-hardening]]` — the dependency + hardening doctrine Serena is held to.
- Primary sources: [repo](https://github.com/oraios/serena) · [docs](https://oraios.github.io/serena/) · [clients](https://oraios.github.io/serena/02-usage/030_clients.html) · [languages](https://oraios.github.io/serena/01-about/020_programming-languages.html) · [security advisories](https://github.com/oraios/serena/security) · [PyPI](https://pypi.org/project/serena-agent/).
