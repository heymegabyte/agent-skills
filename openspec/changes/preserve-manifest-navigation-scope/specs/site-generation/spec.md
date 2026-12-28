## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Preserve manifest navigation scope

The static PWA validator SHALL compare same-origin navigation paths using the serialized URL path prefix defined by the web app manifest standard.

#### Scenario: Encoded path separator

- **WHEN** a start URL or shortcut matches the scope only after decoding a percent escape
- **THEN** the check fails for the affected entry

#### Scenario: Encoded navigation and physical resources

- **WHEN** the navigation URL has the matching encoded prefix and local filenames contain spaces
- **THEN** compare the URL prefix as serialized and continue resolving local filenames from decoded asset paths
