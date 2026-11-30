## ADDED Requirements

### Requirement: Vendored package identity guidance

The release reference SHALL describe how a qualified strict npm archive verifier compares embedded identity with the lockfile and how to interpret a mismatch.

#### Scenario: The lockfile declares an npm alias

- **WHEN** release verification checks a vendored archive referenced through an npm alias
- **THEN** the operator uses the lockfile target package name and selected version as the package identity

#### Scenario: Switch a shared package from a vendored pin to a registry pin

- **WHEN** a consumer adopts a registry version from a release with a canonical signed consumer receipt
- **THEN** deployment verification authenticates the receipt against the expected release workflow and source revision
- **AND** the active lockfile, retained archive and receipt agree on the exact package bytes, including for transitive packages and aliases
