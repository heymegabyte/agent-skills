## Purpose

Verify performance on real routes and provide a private, accessible offline fallback without exempting ordinary public pages from release checks.

## ADDED Requirements

### Requirement: Repeatable performance and offline verification

The guides SHALL distinguish browser measurements, house budgets, implemented validators and manual evidence.

#### Scenario: Offline navigation

- **WHEN** the controlled browser cannot fetch an approved public navigation
- **THEN** the sample serves a precached offline page without caching personalized documents or overriding HTTP errors

#### Scenario: Route styling

- **WHEN** the client hydrates a server-rendered route
- **THEN** the initial styles are available without inline event handlers and the client matches the server markup

#### Scenario: Site gates

- **WHEN** a site is evaluated for publication
- **THEN** the guide requires real route, release and interaction evidence in addition to lab scores

### Requirement: Offline fallback metadata

Public metadata and schema validators SHALL exempt only the root offline.html document with explicit robots noindex metadata. They SHALL fail a build with no remaining public HTML.

#### Scenario: Noindex fallback

- **WHEN** the generated root offline document has an explicit noindex directive
- **THEN** the ordinary public page checks continue on all other pages including nested namesakes
