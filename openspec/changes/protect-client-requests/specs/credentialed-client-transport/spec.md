## Purpose

Keep credentials and bodies on the explicitly configured HTTPS endpoint.

## ADDED Requirements

### Requirement: Explicit API destination

Generated clients SHALL reject insecure or ambiguous base URLs and disable automatic redirects and ambient credentials.

#### Scenario: Configuration error

- **WHEN** the supplied base includes user info, query, fragment or plaintext HTTP
- **THEN** construction fails before dispatch without logging the supplied value

#### Scenario: Credentialed operation

- **WHEN** any generated method sends a request
- **THEN** Fetch rejects redirects and omits ambient credentials while retaining explicit authorization
