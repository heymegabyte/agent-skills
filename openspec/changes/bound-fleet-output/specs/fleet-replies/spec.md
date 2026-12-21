## Purpose

Accept complete provider replies within memory limits and avoid repeating work when a provider stops after a tool action.

## ADDED Requirements

### Requirement: Bounded capture

The adapter SHALL bound child output and refuse untrustworthy replies without replaying possible work.

#### Scenario: Stream exceeds capacity

- **WHEN** records or total output exceed the local capture limit
- **THEN** the adapter fails without sending a partial answer or launching another provider

### Requirement: Reply integrity

The adapter SHALL preserve the text of valid fragments and invalidate narration before a tool action.

#### Scenario: Interrupted command

- **WHEN** a command begins after narration and no later answer arrives
- **THEN** the attempt fails once
