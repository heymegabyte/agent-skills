## Purpose

Let tool callers distinguish local Cloudflare previews from verified API outcomes and control the precise scope of cache invalidation.

## ADDED Requirements

### Requirement: Report confirmed Cloudflare results

The adapter SHALL distinguish previews, failures and completed work and SHALL require explicit scope for cache invalidation.

#### Scenario: Invalid purge selection

- **WHEN** the files array is empty or a whole-zone request conflicts with specific files
- **THEN** no provider request occurs and the tool reports an error

#### Scenario: Provider failure

- **WHEN** the HTTP status, API envelope or a D1 statement reports failure
- **THEN** the tool returns an error without echoing the provider payload

#### Scenario: Local evidence

- **WHEN** a caller requests a policy manifest or a Worker template
- **THEN** derive the result from the local module without claiming live coverage

#### Scenario: Selection and paging

- **WHEN** a caller supplies a zone list, page number or continuation cursor
- **THEN** retain the exact supported scope or reject invalid input before dispatch
