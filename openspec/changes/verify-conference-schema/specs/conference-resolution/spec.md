## Purpose

Preserve individual conference decisions while detecting duplicate exchanges, blank evidence and repeated assumptions.

## ADDED Requirements

### Requirement: Conference resolution integrity

The conference resolution schema SHALL require distinct exchange digests, distinct aggregate evidence entries, distinct unresolved assumptions and nonblank identifiers and text.

#### Scenario: A receipt repeats an exchange

- **WHEN** one exchange digest replaces another in a three-entry array
- **THEN** the validator rejects the repeated digest even though the array length is sufficient

#### Scenario: A reviewer records blank evidence

- **WHEN** an evidence entry contains only whitespace
- **THEN** the validator rejects the entry at its recorded path

#### Scenario: Reviewers agree

- **WHEN** multiple reviewers record identical decisions with shared evidence
- **THEN** the resolver preserves each decision and the schema accepts the deduplicated evidence
