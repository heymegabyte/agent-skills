## Purpose

Preserve the integrity of curated MCP tool lists when generating guides and registry data.

## ADDED Requirements

### Requirement: Retain required pruning policies

Inspection SHALL reject missing required policies and unsupported policy fields before registry publication.

#### Scenario: Required policy removed

- **WHEN** a curated server still exposes tools but its pruning policy disappears
- **THEN** inspection reports policy drift and registry generation leaves previous output intact

#### Scenario: Unsupported restriction

- **WHEN** a policy includes an unknown selector or combines a name strategy with an explicit allowlist
- **THEN** inspection rejects the policy

#### Scenario: Uncurated server

- **WHEN** an otherwise valid server without a policy requirement has no policy
- **THEN** its source remains eligible for inspection
