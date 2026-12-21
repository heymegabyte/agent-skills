## Purpose

Identify examples before network checks and confirm apparent missing documents with a bounded GET request.

## ADDED Requirements

### Requirement: Confirm ambiguous failures

The checker SHALL confirm a HEAD 404 with GET within the original deadline.

#### Scenario: Header-only failure

- **WHEN** HEAD reports a missing document and GET returns a successful response
- **THEN** classify the document by the GET result and preserve evidence of the fallback

### Requirement: Identify examples offline

Inventory SHALL identify known placeholder hosts and sample identifiers before DNS.

#### Scenario: Template link

- **WHEN** documentation shows a placeholder address or example DOI
- **THEN** live and offline reports classify it without sending traffic
