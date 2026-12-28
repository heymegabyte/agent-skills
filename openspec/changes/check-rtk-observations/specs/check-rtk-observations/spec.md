## Purpose

Preserve completed OpenCode shell output when the RTK preview cannot identify the original result for recovery.

## ADDED Requirements

### Requirement: Safe observation and replacement

The hook SHALL require complete absolute paths and keep the first observation intact across repeated calls.

#### Scenario: Incomplete configuration

- **WHEN** a required path is absent or malformed
- **THEN** no shell hook is registered

#### Scenario: Repeated invocation

- **WHEN** a result already carries an RTK receipt and filtering has since been disabled
- **THEN** the original receipt and output remain unchanged

#### Scenario: Invalid preview

- **WHEN** the bridge returns invalid UTF-8 or omits the configured recovery store or artifact identifier
- **THEN** the original output remains visible and enabled receipts report degradation without exposing arguments
