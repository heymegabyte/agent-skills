## Purpose

Report supply chain coverage and scanner failures without running project helpers or disclosing sensitive findings.

## ADDED Requirements

### Requirement: Faithful supply chain report

The command SHALL report exactly five outcomes without running target-provided helper scripts or emitting raw findings.

#### Scenario: Missing tools

- **WHEN** a scanner is absent
- **THEN** identify incomplete coverage and fail in strict mode

#### Scenario: Scanner errors

- **WHEN** a scanner fails operationally
- **THEN** fail the check without asserting a secret was found

#### Scenario: Workflow structure

- **WHEN** remote job or step references are mutable
- **THEN** reject them regardless of quoting or comments and leave unrelated script text intact

#### Scenario: Dependency data

- **WHEN** package metadata contains Git sources or malformed JSON
- **THEN** fail without disclosing the source string
