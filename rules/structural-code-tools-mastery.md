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
  - "concern:code"
  - "concern:security"
---

# Structural Code Tools Mastery — Wield ast-grep + Semgrep, Not Regex

AST-aware tools are the DEFAULT for finding, linting, refactoring, and security-scanning code — not `grep`/`sed`/`perl` regex. Regex is blind to syntax (nesting, multiline, comments, strings) and silently matches wrong (BSD `sed \b` matches nothing — `[[god-tier-engineering]]`). The AI SHOULD reach for these on every structural search, codemod, or scan. They are available as both CLIs and MCP servers (`semgrep` MCP is on the local profile; `ast-grep`/`comby` via CLI + lazy shims).

## The toolbelt (reach for the RIGHT one)

- **ast-grep (`sg`)** — tree-sitter structural search + lint + **codemod/rewrite**, any language, extremely fast. DEFAULT for: "find every call to X", structural find-and-REPLACE, custom lint rules, API migrations. Pattern syntax mirrors the code: `console.log($MSG)` · `$A?.$B` · rewrite with `--rewrite`. YAML rules (`sgconfig.yml`) for repo gates. Prefer over `sed`/`perl` for ANY edit that must respect syntax.
- **Semgrep** — SAST/security + taint analysis + structural match across 30+ langs; richer dataflow than ast-grep. DEFAULT for: security scans on agent-generated code, secret/injection/authz findings, supply-chain. `semgrep --config auto` (registry rules) or `--config <rule.yml>`. Use the **Semgrep MCP** (`semgrep_scan`, `semgrep_scan_with_custom_rule`, `get_abstract_syntax_tree`, `semgrep_findings`) so the AI scans + reads the AST inline.
- **comby** — language-agnostic structural find/replace (balanced-delimiter aware) for codemods in languages ast-grep lacks a grammar for. `comby 'foo(:[args])' 'bar(:[args])' .ts`.
- **ripgrep (`rg`)** — fast TEXT search only: strings, TODOs, config keys, non-code. Not for code structure.
- **knip / ts-prune / dependency-cruiser** — dead-code + architecture (already in `[[code-style]]`); pair with ast-grep for the structural half.

## When to wield them (decision)

- **"Find all usages / every place that …"** → ast-grep pattern (syntax-exact), not `rg` (false positives in strings/comments).
- **Multi-file refactor / rename / API migration / codemod** → ast-grep `--rewrite` (or comby) + verify + tests. NEVER a blind `sed`/`perl` regex sweep over code (`[[god-tier-engineering]]` § BSD sed, Angular backtick-in-comment). Pair with `[[delegate-when-saturated]]` for large bounded codemods — give the agent exact ast-grep patterns, not "read the whole file".
- **Security review of anything the AI wrote** → Semgrep `--config auto` + the Semgrep MCP; triage findings before ship (`[[verification-loop]]`, `[[ai-agent-security]]`).
- **Enforcing a drift / naming gate** → write the detector as an ast-grep YAML rule or a Semgrep rule, not a bespoke regex script (`[[drift-detection]]`, `[[naming-no-transient-prefixes]]`, `[[determinism-ratchet]]` — a repeated correction becomes a structural lint rule).
- **Supply-chain / dep audit** → Semgrep supply-chain + Socket/Trivy MCPs (`[[supply-chain-integrity]]`).

## The mandate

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
