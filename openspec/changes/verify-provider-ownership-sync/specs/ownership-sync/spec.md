## Purpose

Check that each client receives the same ownership rules and intended checkpoint hooks across repeated installations while retaining native instructions.

## ADDED Requirements

### Requirement: Verify ownership independently of client defaults

The verifier SHALL check the complete shared passage, the intended hook commands and repeated instruction delivery.

#### Scenario: Native overlays

- **WHEN** a provider adds unrelated instructions around an intact canonical ownership section
- **THEN** the installed ownership check passes

#### Scenario: Incomplete or duplicate instructions

- **WHEN** a policy is missing, altered or repeated, or a checkpoint command is replaced
- **THEN** the verifier fails without changing the installation

#### Scenario: Repeated projection

- **WHEN** the fleet instruction writer runs twice in an isolated home
- **THEN** every output matches the expected source after each run
