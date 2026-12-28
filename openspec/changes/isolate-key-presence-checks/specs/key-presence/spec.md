## Purpose

Check which keys are available to the selected project without evaluating local configuration or disclosing secret values.

## ADDED Requirements

### Requirement: Project isolated key checks

Each mode SHALL check nonempty values from the current context without executing configuration, reading unrelated worktrees or exposing values.

#### Scenario: Configuration includes shell operations

- **WHEN** local settings contain executable statements or expansions
- **THEN** leave them inert and count only supported literal assignments

#### Scenario: No usable value

- **WHEN** files or broker output contain only whitespace or a broker fails
- **THEN** report the name as missing without returning any value

#### Scenario: Billing overrides

- **WHEN** a billing override is inherited from the shell
- **THEN** warn by name on stderr without adding a mode requirement

#### Scenario: Invalid invocation

- **WHEN** the requested profile is unknown or extra arguments are supplied
- **THEN** fail before probing any provider
