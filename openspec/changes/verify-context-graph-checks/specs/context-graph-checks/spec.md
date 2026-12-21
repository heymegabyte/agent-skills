## Purpose

Verify graph tool discovery and request correlation independently of index availability, including out-of-order replies.

## ADDED Requirements

### Requirement: Independent graph protocol evidence

The graph suite SHALL exercise discovery and invalid tool handling without an indexer and require exactly one JSON-RPC result per expected successful request.

#### Scenario: No indexer configured

- **WHEN** the graph suite runs without a pinned binary
- **THEN** a local stdio process answers initialization and discovery, omits notification replies and rejects unsupported graph operations

#### Scenario: Conflicting replies

- **WHEN** a result stream contains duplicate, missing or extra IDs, an incorrect version or a conflicting error
- **THEN** the test fails before any graph content is used

#### Scenario: Concurrent replies

- **WHEN** valid responses arrive out of request order
- **THEN** each observation is matched by its original request ID
