## Purpose

Keep every Paperclip task traceable to its own verified OpenSpec checklist items across creation, dispatch, review and closeout.

## ADDED Requirements

### Requirement: Each issue resolves to one or more OpenSpec items

The issue registration path SHALL emit exact item markers. Each Paperclip task, including each subtask and recurring execution, MUST map to one or more actual OpenSpec checklist items in authorized repositories.

#### Scenario: A task has a parent
- **WHEN** the parent has valid references and the child has none
- **THEN** the child fails independently until it carries its own verified references

#### Scenario: A reviewed repair
- **WHEN** the explicit map, company, project, version and current description all match
- **THEN** an authorized apply updates only the missing description links, verifies readback and avoids a second write

#### Scenario: Uncertain inventory
- **WHEN** the server returns incomplete pagination, conflicting identity or an invalid task reference
- **THEN** report the gap and never infer or publish a substitute link
