## Purpose

Detect recurring React, JSON and shell failures with tested Semgrep rules and direct code investigations to tools proven to work in the current checkout.

## ADDED Requirements

### Requirement: Canonical engine-validated Semgrep starter policy

The estate SHALL maintain a canonical Semgrep rule location in `agent-skills` covering the three named defect classes — unstable React keys, unvalidated JSON entering a render adapter, and masked Bash required-checks — each rule paired with `ruleid:` positive and `ok:` negative fixtures, validated against a pinned Semgrep CLI, and introduced at WARNING severity before any blocking promotion.

#### Scenario: Starter rules validate against their fixtures

- **WHEN** `bash semgrep-rules/theme-tools/verify.sh` runs with a pinned Semgrep CLI present
- **THEN** each of `theme-react-unstable-key`, `theme-render-unchecked-input`, and `theme-bash-masked-check` passes `semgrep --test` against its paired fixture (positive matches flagged, `ok:` cases clean), and the script exits non-zero if any rule fails to match its fixtures

#### Scenario: Missing Semgrep CLI is an advisory skip, never a masked pass

- **WHEN** `verify.sh` runs where `semgrep` is not installed
- **THEN** it exits 127 with an explicit advisory-skip message and does NOT report success — so a guarded caller can skip without a false green (the discipline `theme-bash-masked-check` itself enforces)

#### Scenario: Promotion to a blocking gate requires baseline + review

- **WHEN** a starter rule is proposed for a blocking `bin/lint-all.sh` gate
- **THEN** a report-only baseline scan on representative application and CI-script targets is recorded, newly introduced findings are reviewed independently, and only then is the rule promoted — fixtures remain excluded from real scans and rule-specific symbols (e.g. `renderSpec`) are scoped to each repo's real boundary first

#### Scenario: Every run closes out with a tested rule or a recorded rationale

- **WHEN** a run surfaces a real regression or a repeated manual correction with no existing owning check
- **THEN** a focused rule (or tightened existing rule) with paired fixtures is added in the canonical location and linked from the relevant skill, OR a short rationale is recorded for why a regression test fits better — never a low-value quota rule, never scoring an individual

### Requirement: Task-routed code-context providers with a cross-file-only hint

The estate SHALL route code-context work by task to verified providers — text with `rg`, supported-document text with `rga`, structural queries with `ast-grep`, symbol references and edits with Serena backed by working language services, call-path/impact analysis with `codegraph` where it is initialized, and broad sanitized audits with Repomix — and SHALL add a CodeGraph/Serena prompt hint only for cross-file work so system prompts stay short.

#### Scenario: Present providers are verified working, not merely installed

- **WHEN** the code-context providers are checked for a checkout
- **THEN** each present provider is proven functional with concrete evidence — RTK reports a version, Context-Mode is active, and Serena returns real resolved symbols from a source file in the checkout — rather than asserted from presence on `PATH` alone

#### Scenario: On-demand tools need no global install

- **WHEN** a structural query needs `ast-grep` and it is absent from `PATH`
- **THEN** it is invoked on demand as `npx -p @ast-grep/cli ast-grep` (the `-p package binary` form, since the bare package name has no default bin) rather than adding a global install, consistent with the lazy-shim pattern

#### Scenario: An absent third-party provider is a recorded gap, not a blind install

- **WHEN** `codegraph` (an unpinned third-party tool whose adoption also requires per-repo initialization and freshness checks across the denominator) is absent
- **THEN** it is recorded as a gap with a resume step requiring a pinned supply-chain review and a multi-session per-repo rollout — never blind-installed to satisfy the routing checklist
