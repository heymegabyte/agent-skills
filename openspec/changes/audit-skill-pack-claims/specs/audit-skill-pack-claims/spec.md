## Purpose

Ensure the local skill pack advisory can certify only a complete numbered catalog with readable local manifests and a valid pack inventory.

## ADDED Requirements

### Requirement: Complete pack claim evidence

The wrapper SHALL accept only no arguments or one JSON flag, check the numbered category inventory and preserve the shared lint contract.

#### Scenario: Incomplete inventory

- **WHEN** the catalog is empty, a numbered directory lacks a manifest, a declared category disappears or a category or manifest is linked
- **THEN** the command exits 2 with a diagnostic and no stdout report

#### Scenario: Completed audit

- **WHEN** the catalog and pack declarations can be audited
- **THEN** clean and drift reports preserve statuses 0 and 1 with matching counts and a single JSON envelope in machine mode

#### Scenario: Unsupported arguments

- **WHEN** an option is unknown, repeated or accompanied by an operand
- **THEN** usage goes to stderr and the command exits 2 without stdout
