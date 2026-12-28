## Purpose

Keep retry identities stable and distinguish missing responses from damaged cache entries without extending their lifetime unexpectedly.

## ADDED Requirements

### Requirement: Repeatable request identity

The utility SHALL expose the documented UUID formats, preserve one valid request identity and reject ambiguous headers.

#### Scenario: Clock stalls

- **WHEN** callers generate more than a full counter range at a frozen clock
- **THEN** UUIDv7 remains strictly ordered and version and variant bits remain valid within the module instance

#### Scenario: Header is malformed

- **WHEN** a required key has a stray quote, bad escape or multiple values
- **THEN** the guard returns HTTP 400 without echoing the supplied value

### Requirement: Completed-response cache

The helper SHALL read without renewing by default, distinguish corrupt values from misses and reserve best-effort renewal for explicitly provided valid TTLs.

#### Scenario: Cached response is corrupt

- **WHEN** KV returns malformed JSON
- **THEN** a typed read error retains the failure cause and no write occurs
