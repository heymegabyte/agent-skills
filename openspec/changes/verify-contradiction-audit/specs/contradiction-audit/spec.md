## Purpose

Locate conflicting directives in active Markdown with reproducible line references and disclose when the corpus could not be checked.

## ADDED Requirements

### Requirement: Reproducible lexical evidence

The auditor SHALL retain original line numbers and compare directives across distinct active Markdown files.

#### Scenario: Policy and examples

- **WHEN** examples in fences, comments and metadata surround opposing policies
- **THEN** only the policies supply candidate locations

#### Scenario: Vendor choices

- **WHEN** two positive directives select distinct unambiguous alternatives
- **THEN** the pair receives HIGH confidence while compatible exclusions yield no vendor clash

### Requirement: Advisory reporting

The auditor SHALL distinguish completed scans from unavailable input.

#### Scenario: Findings in CI

- **WHEN** candidates exist
- **THEN** the complete report is emitted with exit zero

#### Scenario: No readable corpus

- **WHEN** the directory is missing or an input cannot be decoded
- **THEN** the audit fails without a clean report
