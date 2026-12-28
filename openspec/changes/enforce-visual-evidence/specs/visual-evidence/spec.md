## Purpose

Require fresh visual scores and valid local comparisons before accepting a screenshot or logo review.

## ADDED Requirements

### Requirement: Verified visual checks

Validators SHALL require affirmative evidence and active instructions SHALL use a reviewer capable of producing text.

#### Scenario: Missing or malformed evidence

- **WHEN** required inputs are absent, inconsistent or malformed
- **THEN** the gate fails without reporting a successful review

#### Scenario: Source comparison

- **WHEN** matching-size captures receive complete passing grades through the subscription CLI
- **THEN** report the measured scores without relying on a cached pass

#### Scenario: Logo comparison

- **WHEN** a source logo is declared
- **THEN** compare its local raster to the brand primary without network access
