---
last_reviewed: 2026-12-18
superseded_by: null
name: "structural-code-tools-mastery"
priority: 2
pack: "core"
triggers:
  - "refactor"
  - "codemod"
  - "rename"
  - "find all"
  - "search the codebase"
  - "usages of"
  - "replace across"
  - "security scan"
  - "sast"
  - "ast-grep"
  - "semgrep"
  - "structural"
  - "pattern"
  - "lint rule"
  - "migrate api"
paths:
  - "concern:software-project"
  - "concern:typescript"
---

# Structural Code Tools Mastery — Wield ast-grep + Semgrep, Not Regex

AST-aware tools are the DEFAULT for finding, linting, refactoring, and security-scanning code — not `grep`/`sed`/`perl` regex. Regex is blind to syntax (nesting, multiline, comments, strings) and silently matches wrong (BSD `sed \b` matches nothing — `[[god-tier-engineering]]`). The AI SHOULD reach for these on every structural search, codemod, or scan. They are available as both CLIs and MCP servers (`semgrep` MCP is on the local profile; `ast-grep`/`comby` via CLI + lazy shims).

## The toolbelt (reach for the RIGHT one)

- **ast-grep (`sg`)** — tree-sitter structural search + lint + **codemod/rewrite**, for supported grammars. DEFAULT for: "find every call to X", structural find-and-REPLACE, custom lint rules, API migrations. Pattern syntax mirrors the code: `console.log($MSG)` · `$A?.$B` · rewrite with `--rewrite`. YAML rules (`sgconfig.yml`) for repo gates. Prefer over `sed`/`perl` for ANY edit that must respect syntax.
- **Semgrep** — SAST/security + taint analysis + structural match across 30+ langs; richer dataflow than ast-grep. DEFAULT for: security scans on agent-generated code, secret/injection/authz findings, supply-chain. Use `semgrep scan --config <rule.yml>` locally. Registry rules require approved network access. Use the **Semgrep MCP** (`semgrep_scan`, `semgrep_scan_with_custom_rule`, `get_abstract_syntax_tree`, `semgrep_findings`) so the AI scans + reads the AST inline.
- **comby** — language-agnostic structural find/replace (balanced-delimiter aware) for codemods in languages ast-grep lacks a grammar for. `comby 'foo(:[args])' 'bar(:[args])' .ts`.
- **ripgrep (`rg`)** — fast TEXT search only: strings, TODOs, config keys, non-code. Not for code structure.
- **knip / ts-prune / dependency-cruiser** — dead-code + architecture (already in `[[code-style]]`); pair with ast-grep for the structural half.

## When to wield them (decision)

- **"Find all usages / every place that …"** → ast-grep pattern (syntax-exact), not `rg` (false positives in strings/comments).
- **Multi-file refactor / rename / API migration / codemod** → ast-grep `--rewrite` (or comby) + verify + tests. NEVER a blind `sed`/`perl` regex sweep over code. Pair with `[[delegate-when-saturated]]` for large bounded codemods — give the agent exact ast-grep patterns, not "read the whole file".
- **Security review of anything the AI wrote** → reviewed local Semgrep rules and an approved MCP where available; triage findings before ship (`[[verification-loop]]`, `[[ai-agent-security]]`).
- **Enforcing a drift / naming gate** → write the detector as an ast-grep YAML rule or a Semgrep rule, not a bespoke regex script (`[[drift-detection]]`, `[[naming-no-transient-prefixes]]`, `[[determinism-ratchet]]` — a repeated correction becomes a structural lint rule).
- **Supply-chain / dep audit** → Semgrep supply-chain + Socket/Trivy MCPs (`[[supply-chain-integrity]]`).

## Task → provider routing (short-prompt discipline)

Route code-context by task; load the heavy cross-file providers ONLY for cross-file work so system prompts stay short:

- **Plain text** (strings, TODOs, config keys, logs) → `rg` (ripgrep).
- **Text inside documents** (PDF/docx/zip/gz and other non-plaintext) → `rga` (ripgrep-all).
- **Code structure** (syntax-exact find / within-file find-and-replace / codemod) → `ast-grep` — on demand via `npx -p @ast-grep/cli ast-grep` (no global install; the bare package name has no default bin, so `npx @ast-grep/cli` fails).
- **Symbol references + safe edits/renames** → **Serena** (MCP, backed by working language services) — a cross-file lever, not for a single-file tweak.
- **Call paths + change impact** → **codegraph** where initialized per repo + freshness-checked — a recorded gap until a pinned supply-chain review (`[[ai-agent-security]]`) and multi-repo init; fall back to `ast-grep` usages + Serena references meanwhile.
- **Broad sanitized audit** (whole-repo / CEO / agent) → scoped **Repomix** (count tokens, chunk, log coverage + exclusions, protect secrets); preserve raw JSON/logs.
- RTK + Context-Mode keep large output out of context — prefer them over raw dumps for >~20-line results.

**Cross-file-only hint:** name CodeGraph/Serena in a prompt only when the task genuinely spans files — a single-file edit needs neither, and adding them bloats the prompt.

<!-- grow-ok -->
<!-- +14 lines: the goal-mandated §2/§3 task→provider routing block (rg/rga/ast-grep/Serena/codegraph/Repomix) + the cross-file-only short-prompt hint; contract-guarded by tests/code-context-routing.test.mjs. -->

## The mandate

- Prefer pinned local tooling. Verify executable identity and authorize downloads before using npx. Preview matches and inspect diffs. Use language services for aliases and shadowed symbols.
- **Default to AST tools for code; regex only for genuine free-text.** A code edit expressed as a regex is a defect waiting to happen — express it as an ast-grep/comby pattern that respects the grammar.
- **A correction that recurs becomes a structural lint rule** (ast-grep/Semgrep YAML), wired into the repo's `lint`/gates so it can't regress (`[[determinism-ratchet]]` · `[[audit-arc-maturity-ladder]]`). Hooks > rules > prompts.
- **Prefer the MCP when inline reasoning helps** (Semgrep MCP to scan + read AST during a task), the CLI for bulk/CI.
- **Scans run against agent-generated code too** — the AI reviews its OWN output structurally before declaring done.

## Anti-patterns

- `sed -i`/`perl -pe` sweeping over source to rename a symbol or migrate an API (breaks on nesting, multiline, strings, comments; BSD `\b` matches nothing).
- `grep`/`rg` to "find all callers" then editing by hand — misses syntax, hits strings/comments.
- A one-off regex detector for a drift class an ast-grep/Semgrep rule would catch structurally + reusably.
- Shipping agent-written code without a Semgrep pass on security-relevant surfaces.

## Cross-links

`[[god-tier-engineering]]` (regex-on-code anti-patterns) · `[[code-style]]` (knip/ts-prune/dep-cruiser) · `[[drift-detection]]` + `[[naming-no-transient-prefixes]]` (structural gates) · `[[determinism-ratchet]]` + `[[audit-arc-maturity-ladder]]` (correction → lint rule) · `[[delegate-when-saturated]]` (exact patterns for codemod agents) · `[[verification-loop]]` + `[[ai-agent-security]]` + `[[supply-chain-integrity]]` (Semgrep in gates) · `[[tool-design-as-api]]` (the Semgrep/ast-grep MCP contracts).
