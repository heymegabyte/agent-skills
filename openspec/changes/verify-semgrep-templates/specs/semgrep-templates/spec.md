## Purpose

Exercise shipped Semgrep rules against known matches and counterexamples so maintainers can distinguish a working rule from a skipped scan.

## ADDED Requirements

### Requirement: Executable Semgrep templates

The template suite SHALL check schema and behavior for every shipped rule and report an explicit skip when Semgrep is unavailable.

#### Scenario: Installed rules

- **WHEN** the baseline and three custom rules are installed in the lint directory
- **THEN** a strict local scan reports the expected findings without rule errors

#### Scenario: Standalone rules

- **WHEN** a project loads the architecture template
- **THEN** it detects the documented examples and passes the paired negative controls
