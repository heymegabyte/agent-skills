## Purpose

Expose missing or conflicting tier assignments by comparing agent profiles and aliases with the routing policy.

## ADDED Requirements

### Requirement: Auditable three-tier comparison

The checker SHALL compare every agent filename and sibling alias against exactly one active claim list per tier using only leading YAML metadata.

#### Scenario: Consistent declarations

- **WHEN** all profiles have a supported tier or matching versioned model and claims agree
- **THEN** the checker reports three clean tiers and exits zero

#### Scenario: Invalid inputs

- **WHEN** inventory, metadata or rule declarations are missing, malformed or duplicated
- **THEN** the checker returns nonzero and identifies the input error in the selected report format

#### Scenario: Wrong assignment

- **WHEN** a valid profile is claimed in a different tier
- **THEN** both missing directions are visible and the command exits one

#### Scenario: Extracted npm archive

- **WHEN** a recognized npm package omits all documented sibling links
- **THEN** the checker compares the declared aliases using the canonical agents only if the exact exclusions match the router and both package identities agree
- **AND** a checkout with missing tracked links fails the gate
