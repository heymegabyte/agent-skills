## Purpose

Require fresh, correlated observations from the selected runtime tools before crediting a successful context probe.

## ADDED Requirements

### Requirement: Require positive runtime evidence

The probe SHALL verify the actual fixture and the requested local tooling before emitting a verified receipt.

#### Scenario: Misleading graph data

- **WHEN** a graph response includes the marker only in a diagnostic or a different file
- **THEN** fail during graph search

#### Scenario: Invalid context response

- **WHEN** initialization, framing, request correlation or stats content is invalid
- **THEN** fail at the corresponding stage without printing provider data

#### Scenario: Stale RTK evidence

- **WHEN** the supplied binary or policy evidence differs from the fresh doctor inspection
- **THEN** stop before presenting search output through RTK
