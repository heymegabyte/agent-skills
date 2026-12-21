## Purpose

Keep documented provider selection and fallback advice attributable to a single task.

## ADDED Requirements

### Requirement: Active task routes

The test SHALL require a unique visible route for each documented task and verify fallback advice within the correct route.

#### Scenario: A provider occurs only in an example

- **WHEN** a route is hidden inside a comment or fenced code
- **THEN** validation fails

#### Scenario: Fallback advice is misplaced

- **WHEN** a fallback appears only in another section
- **THEN** validation fails even if the correct provider appears first

#### Scenario: Routing ends the document

- **WHEN** the final section contains the complete active routing table
- **THEN** validation succeeds without a subsequent heading
