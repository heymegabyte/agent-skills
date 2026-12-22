## Purpose

Protect completed shell output and remote receipt processing from ambiguous input and incomplete transfers.

## ADDED Requirements

### Requirement: Validate RTK inputs before execution

The presenter and collector SHALL reject ambiguous inputs before side effects and preserve the existing success and fallback contracts.

#### Scenario: Private argument failure

- **WHEN** the presenter receives an abbreviated, blank, repeated or unknown selector
- **THEN** return a usage error without printing private values, filtering or retaining data

#### Scenario: Ambient Python configuration

- **WHEN** OpenCode runs its bundled RTK helpers with an unrelated Python module search path
- **THEN** use the bundled modules and preserve recoverable output

#### Scenario: Invalid collection request

- **WHEN** either lookback is outside its bounds or the collector receives the wrong number of arguments
- **THEN** return a usage error before local or remote collection

#### Scenario: Incomplete remote receipt

- **WHEN** the remote reader fails after writing bytes or exceeds the receiver limit
- **THEN** return failure without delivering a partial batch to the receiver
