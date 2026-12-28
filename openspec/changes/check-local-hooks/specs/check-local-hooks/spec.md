## Purpose

Make local pre-commit checks observe formatted inputs and use the repository Markdown version.

## ADDED Requirements

### Requirement: Ordered local validation

The hook SHALL run ShellCheck after shfmt and validate packs after Markdown formatting. The Markdown formatter SHALL use the same version as the full lint gate.

#### Scenario: Mixed staged files

- **WHEN** shell files, Python files, workflows and rule documents are selected together
- **THEN** all seven local commands run with their intended inputs and validators observe completed formatting

### Requirement: Preserve commit safeguards

The hook SHALL retain autofix staging for Markdown, shell formatting and Ruff, retain Python compilation when Ruff is absent and propagate validator failures.

#### Scenario: Python fallback

- **WHEN** Ruff is absent
- **THEN** Python compilation runs on the selected Python files

#### Scenario: Validation fails

- **WHEN** a selected validator exits nonzero
- **THEN** the pre-commit hook returns failure
