## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## ADDED Requirements

### Requirement: Unambiguous context responses

The workflow SHALL reject repeated JSON keys and nonfinite numbers before trusting context evidence.

#### Scenario: Conflicting search result

- **WHEN** a nested tool error flag repeats with a different value
- **THEN** return no excerpt from that response

#### Scenario: Number overflow

- **WHEN** an exponent overflows in a session reply, readiness response or final journal entry
- **THEN** reject the evidence and preserve prior journal bytes
