## Purpose

Distinguish website creation and rebuild requests from narrower tasks while respecting project evidence and reserving recovery guidance for genuine site work.

## ADDED Requirements

### Requirement: Distinguish build intent from supporting topics

The router SHALL avoid inferring a whole website project solely from a supporting topic.

#### Scenario: Component request

- **WHEN** a user requests a logo lookup, component inspection or database rebuild in a blank project
- **THEN** the router preserves direct topic matches without setting website intent or expanding the website pack

#### Scenario: Site creation or domain rebuild

- **WHEN** a user requests a site, landing page or domain rebuild
- **THEN** both budget profiles include the seven recovery entries in the shortlist

#### Scenario: Existing website project

- **WHEN** a project has an existing website marker
- **THEN** retain the project fingerprint even for a narrow prompt
