## Purpose

Deliver each advertised skill with its supporting resources and current platform guidance. Keep installed copies usable away from the source checkout.

## ADDED Requirements

### Requirement: Consistent adapter guidance

The shared stack and resource ownership rules SHALL survive platform projection without changing unrelated local files.

#### Scenario: Verify the generated descriptions

- **WHEN** a compact platform description still recommends the retired stack
- **THEN** the check fails and regeneration restores the supported choices

#### Scenario: Preserve external content

- **WHEN** a path in a checkout points outside the repository
- **THEN** the mirror writer skips that link and leaves its target untouched
