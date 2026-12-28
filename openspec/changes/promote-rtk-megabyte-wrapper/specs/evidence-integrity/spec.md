## ADDED Requirements

### Requirement: Megabyte adoption

Megabyte wrapper adoption SHALL be tied to the release serving the verified assets.

#### Scenario: A candidate contains correct assets but the live health endpoint fails

- **WHEN** a candidate contains correct assets but the live health endpoint fails
- **THEN** record a build success and keep production adoption open
