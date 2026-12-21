## Purpose

Preserve resource identity and secrets during provisioning and give operators a safe recovery path when creation cannot be confirmed.

## ADDED Requirements

### Requirement: Preserve outcome and scope

The server SHALL use runtime configuration, bound the full HTTP exchange and distinguish
failed workflow verification from completed creation.

#### Scenario: Follow-up read fails

- **WHEN** creation returns an ID and the workflow is unavailable
- **THEN** the tool reports an error with the ID and a read-only recovery action

#### Scenario: Response stalls

- **WHEN** the response body exceeds its deadline
- **THEN** the request times out and stops reading

### Requirement: Protect provisioning evidence

The server SHALL withhold secret command streams and verify binding identity before applying edits.

#### Scenario: Binding conflict

- **WHEN** a binding exists on another resource
- **THEN** the tool reports a conflict and leaves the configuration unchanged
