## Purpose

Make shared standards and pack guidance usable from an offline checkout.

## ADDED Requirements

### Requirement: Kernel guidance follows the executable router

The kernel SHALL identify the selected IDs, explain omissions and retain stable standards references.

#### Scenario: Named pack exceeds available budget

- **WHEN** a caller routes a named pack with a limited budget
- **THEN** the guidance distinguishes eligible members, selected instructions and omitted candidates
- **AND** it treats missing dependencies as unresolved

#### Scenario: Existing standards citation

- **WHEN** a reader follows a short standards link
- **THEN** the anchor resolves to the named section and the index describes its current scope
