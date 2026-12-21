## Purpose

Preview fleet configuration offline, apply reviewed changes to the intended agents and verify the result while preserving operator settings.

## ADDED Requirements

### Requirement: Preserve the reviewed skill set

The helper SHALL check a stable selection across read, write and verification, rejecting conflicting version evidence and malformed requests.

#### Scenario: Selection changes during I/O

- **WHEN** the caller or transport changes its own array
- **THEN** the original selection still governs the write and readback

#### Scenario: Native pins conflict

- **WHEN** explicit native version selections contradict the owner or reviewed request
- **THEN** reconciliation fails before writing or certifying the result
