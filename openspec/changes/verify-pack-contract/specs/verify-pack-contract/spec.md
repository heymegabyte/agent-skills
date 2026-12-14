## ADDED Requirements

### Requirement: Verify pack declarations against distributed files

The repository SHALL enforce the documented pack contract.

#### Scenario: Local verification

- **WHEN** the release is checked against the catalog
- **THEN** Validate every rule, numbered skill and helper, compare declared claims with actual members, and check the unpacked archive with the same parser. Unexpected overlaps remain visible.
