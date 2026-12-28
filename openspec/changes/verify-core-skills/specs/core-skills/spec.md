## Purpose

Keep generated briefs, shared policies and packaged skills consistent about inventory identifiers, approval boundaries and delivery guarantees.

## ADDED Requirements

### Requirement: Consistent skill handoffs

A generated brief SHALL use the inventory reader's organization codes. Policy and memory guidance SHALL preserve scope, provenance and approval boundaries. Platform instructions SHALL distinguish delivery guarantees, plan limits and transactional behavior.

#### Scenario: An agent follows the brief

- **WHEN** it writes the example and checks an empty inventory
- **THEN** the validator identifies the documented organization and reports the missing floor

#### Scenario: A second client reads the package

- **WHEN** it loads a generated skill
- **THEN** its guidance agrees with the canonical instructions and its linked resources resolve
