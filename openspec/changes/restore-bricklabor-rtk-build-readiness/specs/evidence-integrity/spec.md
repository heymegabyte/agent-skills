## ADDED Requirements

### Requirement: Brick Labor build readiness

Build evidence SHALL identify the exact Brick Labor candidate and distinguish compilation from database readiness.

#### Scenario: The candidate builds but required migrations remain unresolved

- **WHEN** the candidate builds but required migrations remain unresolved
- **THEN** record the successful build without claiming production readiness
