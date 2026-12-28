## Purpose

Run repository checks predictably with the selected Node runtime and local tools. Preserve diagnostics and prevent failed checks from appearing successful.

## ADDED Requirements

### Requirement: Select the parent runtime for isolated hooks

The isolated lint hook fixture SHALL select the parent Node executable without using a developer's version manager under the temporary home.

#### Scenario: The parent path starts with a Node shim

- **WHEN** a shell starts in the isolated fixture and resolves node by name
- **THEN** the selected runtime matches the parent executable
- **AND** a stand-in ahead of the developer path is never invoked
