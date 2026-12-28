## Purpose

Keep dynamic paths outside the managed asset rule and protect origin cache policy.

## ADDED Requirements

### Requirement: Separate private and public responses

The hardener SHALL scope asset eligibility to the assets prefix and honor origin freshness without imposing a browser lifetime.

#### Scenario: Private path with a media extension

- **WHEN** a request targets `/api/private.webp`
- **THEN** the dynamic bypass applies and the asset policy cannot override it

#### Scenario: Existing broad policy

- **WHEN** an active managed cache rule still uses the older broad matcher
- **THEN** the hardener reports the phase for review without adding further cache rules
