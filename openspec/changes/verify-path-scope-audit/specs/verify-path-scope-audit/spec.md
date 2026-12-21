## Purpose

Detect overly broad path declarations from validated rule metadata.

## ADDED Requirements

### Requirement: Accurate advisory findings

The audit SHALL count explicit wildcard rules and suggest detectable concerns for non-core rules with at least two distinct relevant trigger declarations.

#### Scenario: Inline and block syntax

- **WHEN** a domain rule includes a wildcard in an inline or block sequence with two triggers
- **THEN** the report includes its actual trigger count and a router-supported concern where one applies

#### Scenario: Unrelated text

- **WHEN** nested metadata, comments or body text mention wildcards
- **THEN** these mentions do not establish universal routing

#### Scenario: Incomplete discovery

- **WHEN** the rules directory is empty, redirected or contains malformed routing metadata
- **THEN** the CLI exits with status 2 and no partial JSON report
