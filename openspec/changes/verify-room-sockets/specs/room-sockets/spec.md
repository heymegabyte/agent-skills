## Purpose

Keep room presence accurate across reconnects, hibernation and multiple connections from the same member.

## ADDED Requirements

### Requirement: Maintain room-scoped presence

The sample SHALL route one verified room to one object, restore connection metadata, handle departures and stop reconnecting on intentional closure.

#### Scenario: Observe lifecycle outcomes

- **WHEN** one member closes one of two connections
- **THEN** the member remains in the presence snapshot until the final connection leaves.
