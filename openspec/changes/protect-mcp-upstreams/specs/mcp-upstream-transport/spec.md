## Purpose

Protect explicit API credentials and request bodies when MCP tools call upstream services.

## ADDED Requirements

### Requirement: Fixed upstream destination

The generator and provider servers SHALL use trusted HTTPS destinations and disallow automatic redirects and ambient credentials.

#### Scenario: Redirecting service

- **WHEN** an upstream request encounters a redirect
- **THEN** Fetch rejects the redirect without forwarding the request body

#### Scenario: Invalid service configuration

- **WHEN** a configured API destination includes plaintext HTTP, user info, a fragment or a query
- **THEN** the generator or runtime rejects it without sending a credentialed request
