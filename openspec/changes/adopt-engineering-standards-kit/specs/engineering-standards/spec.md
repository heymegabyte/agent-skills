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
