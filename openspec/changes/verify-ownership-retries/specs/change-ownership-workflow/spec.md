## Purpose

Keep one agent accountable for each change across concurrent sessions, checkpoints and handoffs. Verify that repeated setup preserves ownership.

## ADDED Requirements

### Requirement: Verify ownership intent

Ownership operations SHALL refuse conflicting retries, self-transfers and options unsupported by the selected command.

#### Scenario: Same owner requests new scope

- **WHEN** the owner repeats a claim with different explicit dependencies, allowed areas or note
- **THEN** the command returns 3 and preserves the original record

#### Scenario: Equivalent retry

- **WHEN** the owner omits terms or repeats equivalent terms in a different order
- **THEN** the command succeeds without rewriting the claim

#### Scenario: Invalid transfer

- **WHEN** the sender and recipient are identical or the transfer includes a claim-only option
- **THEN** the command returns 2 and leaves the handoff history unchanged
