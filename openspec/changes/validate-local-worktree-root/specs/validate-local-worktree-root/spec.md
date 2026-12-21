## Purpose

Keep worktree creation and authorization bound to the same verified directory even if a configured link changes.

## ADDED Requirements

### Requirement: Validate the configured worktree root before side effects

The local adapter SHALL require the configured worktree root to resolve to an existing directory before constructing providers or mutating the checkout. It SHALL report distinct diagnostics that identify the configured path and distinguish a missing root from a regular-file target.

#### Scenario: Missing worktree root

- **WHEN** the configured root is missing
- **THEN** the adapter reports that the configured path is missing before constructing a provider or mutating the checkout

Verification uses the host-approved Bun root check.

#### Scenario: Regular file as worktree root

- **WHEN** the configured root resolves to a regular file
- **THEN** the adapter reports that the configured path is not a directory before constructing a provider or mutating the checkout

Verification uses the host-approved Bun root check.

### Requirement: Reuse one canonical worktree root

The adapter SHALL accept a symlink to an existing directory and reuse a single binding for the validated canonical directory as both the Git worktree creation parent and the sole `safeWorktreeRoots` entry. Temporary acceptance paths and run status SHALL stay outside production files.

#### Scenario: Directory symlink is retargeted after validation

- **GIVEN** the adapter has validated a configured symlink to an existing directory
- **WHEN** the host-approved Bun root check retargets the symlink and requests real Git worktree creation
- **THEN** Git creates the worktree under the originally resolved canonical directory

#### Scenario: Both consumers use the same canonical binding

- **WHEN** the host-approved Bun root check inspects the adapter source
- **THEN** the same canonical directory variable supplies the Git worktree creation parent and the only entry in `safeWorktreeRoots`
