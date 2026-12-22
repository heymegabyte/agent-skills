## Purpose

Prove that a scheduled Codex run can query the graph, inspect filtered output and recover the original evidence in one trace. Retain indexes while the outcome remains uncertain.

## ADDED Requirements

### Requirement: Unambiguous tool results

The observer SHALL require unique native call identifiers and reject failed events as evidence.

#### Scenario: Reused identifier

- **WHEN** a call identifier appears twice in a session
- **THEN** that session cannot certify a scheduled run

#### Scenario: Misleading success text

- **WHEN** a failed event contains a fixture marker or an explicit exit code has the wrong type
- **THEN** the verifier cannot credit that evidence
