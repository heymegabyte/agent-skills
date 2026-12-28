## Purpose

Generate trustworthy per-agent summaries without exposing private task details from invalid or unrelated log entries.

## ADDED Requirements

### Requirement: Validate before reporting

The tracker SHALL reject malformed metrics and invalid records without exposing record contents or partial results.

#### Scenario: Invalid record follows valid records

- **WHEN** a log contains blank lines, valid entries and then malformed JSON
- **THEN** report the physical line, exit unsuccessfully and omit the report and input text

#### Scenario: Reserved names

- **WHEN** a legal agent name matches an inherited object property
- **THEN** aggregate it like any other name with exact counts and the documented thresholds

#### Scenario: Ambiguous arguments

- **WHEN** the supplied input flag is repeated or lacks its value
- **THEN** reject the arguments without consulting a fallback file
