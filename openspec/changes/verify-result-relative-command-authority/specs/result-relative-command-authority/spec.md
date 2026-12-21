## Purpose

Apply a user’s selection to the item they actually saw, then recheck its identity, revision and permissions before acting.

## ADDED Requirements

### Requirement: Reauthorize displayed result references

A result-relative action SHALL resolve the ordered, displayed stable identifiers for the active scope and verify current resource authority before acting.

#### Scenario: Conditions change after displaying results

- **WHEN** a user selects a position from an earlier result
- **THEN** the action uses the stable identifier tied to that displayed position
- **AND** a scope change, publication revision conflict or withdrawn grant prevents action
- **AND** a browser or integration test distinguishes current display order from backend order
