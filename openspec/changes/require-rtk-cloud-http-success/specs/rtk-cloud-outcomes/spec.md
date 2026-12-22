## Purpose

Prevent incomplete HTTP responses from authorizing or confirming delivery.

## ADDED Requirements

### Requirement: Complete HTTP response

The collector SHALL require HTTP 200 before trusting a lookup or counting an export.

#### Scenario: Partial lookup

- WHEN a 206 response contains an empty observations list
- THEN no attempt is claimed and no submission is sent

#### Scenario: Deferred export

- WHEN a POST returns 202 with an empty JSON object
- THEN the attempt stays pending without replay or a successful export count
