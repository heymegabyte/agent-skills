## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Public business contact details

The contact gate SHALL use public service areas when explicitly configured and otherwise require the public storefront address.

#### Scenario: Mobile business

- **WHEN** service_area_only is true
- **THEN** require a public area and reject known private street details in output without printing the address

#### Scenario: Storefront

- **WHEN** a public phone, address or name is only in scripts, unrelated digits or metadata
- **THEN** the page fails the static check
