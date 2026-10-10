---
name: "semantic-code-first"
priority: 2
pack: "ai"
triggers:
  - "rename symbol"
  - "find references"
  - "cross-file refactor"
  - "where is this function used"
  - "large codebase"
  - "monorepo refactor"
  - "serena"
  - "semantic code"
  - "find all callers"
  - "safe rename"
paths:
  - "src/**"
  - "worker/**"
  - "apps/**"
  - ".serena/**"
---

# Semantic-Code-First (Escalation Ladder)

On a large, structured codebase, reach for the cheapest tool that answers the question — and escalate to compiler-accurate semantics (Serena LSP) before brittle text surgery. Full setup + tradeoffs: `[[semantic-code-navigation]]`.

## The ladder (law, not suggestion)

1. **Lexical** — `Grep`/ripgrep. Literal text. Default.
2. **Structural** — ast-grep. Shape-aware find/replace. Pattern refactors.
3. **Semantic** — Serena (`find_symbol` → `find_referencing_symbols` → `rename_symbol` / `replace_symbol_body`). Cross-file renames, true references, safe refactors.
4. **Associative** — embeddings. Fuzzy concept discovery.

Never hand-edit a symbol across >3 files with `Edit` when `rename_symbol` does it atomically. Never grep for callers when `find_referencing_symbols` returns true references (grep catches comments + unrelated names).

## Gate: is Serena even worth it here?

Reach for it ONLY when ALL hold:

- Repo is large + structured (~>20K LOC), statically-typed (TS/JS, Go, Rust, Java, C#, PHP, C/C++).
- Agent lacks a native index (Claude Code, Codex, Gemini CLI) — **NOT inside Cursor** (redundant).
- Task is code navigation/refactor — **not** prose, config, data, or greenfield authoring.

Otherwise native tools win: the fixed ~16–18K-token Serena tool surface is net-negative on small/greenfield work and you hit context limits *faster*. See the decision table in `[[semantic-code-navigation]]`.

## Hard gates when Serena IS used

- **Pin ≥ v1.7.0** (patched SSTI→RCE) and a release/commit, never `main`. Per `[[supply-chain-integrity]]`.
- **Context `claude-code`** on Claude Code (excludes duplicate tools + prevents native-Edit denial). Generic `ide` elsewhere.
- **Never point Serena at an untrusted repo** (open symlink traversal #2144). Localhost only; dashboard/HTTP never on `0.0.0.0`.
- **GPL-3.0 — external process only.** Never bundle Serena into the shipped plugin, a forged `mcp-servers/*` server, or product code. Per `[[vendor-risk-tiering]]` (supporting tier) + `19-mcp-authoring/SKILL.md`.
- **No fabricated metrics.** Serena has no public benchmark; never quote a token-savings % as fact (`[[slop-detection]]`).

## Anti-patterns

- Installing Serena on a one-line site build / small marketing repo (skills 15/16) — pure context tax, zero payoff.
- Tracking `main` or an unpinned `uvx --from git+...@HEAD` — ships an unpatched RCE surface.
- Leaving `--context desktop-app` (the default) on Claude Code — full tool duplication + native-Edit conflicts.
- Importing SolidLSP/Serena into a forged MCP server to "reuse the LSP layer" — GPL contamination.

## Cross-links

- `[[semantic-code-navigation]]` — full guide, tool list, per-client setup, hardened `.serena/project.yml`.
- `[[context-engineering]]` — Serena is JIT retrieval at the symbol level.
- `[[supply-chain-integrity]]` · `[[vendor-risk-tiering]]` · `[[mcp-server-hardening]]` — the dependency + hardening doctrine.
- `[[mcp-namespace-discipline]]` — if Serena's tool names collide with another active server.
