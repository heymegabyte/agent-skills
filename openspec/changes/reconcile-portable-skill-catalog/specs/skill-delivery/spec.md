## Purpose

Deliver each advertised skill with its supporting resources and current platform guidance. Keep installed copies usable away from the source checkout.

## ADDED Requirements

### Requirement: Consistent skill delivery

Every advertised skill SHALL resolve to its intended content and supporting files in each supported delivery format.

#### Scenario: Check a generated catalog

- **WHEN** a generated manifest omits a required file or has stale data
- **THEN** the local check fails without modifying the checkout

#### Scenario: Install the package

- **WHEN** a consumer uses the published archive without the original checkout
- **THEN** the advertised entry points and declared modules resolve inside the package
