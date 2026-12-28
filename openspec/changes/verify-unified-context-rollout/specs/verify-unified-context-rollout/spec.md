## Purpose

Qualify the shared context workflow through a limited trial and paired evaluation before authorized rollout, with evidence and rollback instructions for each target.

## ADDED Requirements

### Requirement: Unified workflow rollout

The fleet SHALL implement this capability with observable evidence. Carry the prior changes through a real bounded OpenSpec canary, paired evaluation and authorized per-target rollout using existing fleet reporting.

#### Scenario: Fleet claims reflect observed behavior

- **WHEN** a registered profile is inventoried and tested
- **THEN** the report distinguishes observed execution from loading and installation and records blockers, paired results and reproducible rollback
