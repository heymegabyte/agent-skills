## ADDED Requirements

### Requirement: Ubuntu readiness boundary

Readiness evidence SHALL distinguish startup of the approved local service from runtime authorization for each integration.

#### Scenario: The service responds but a client still stalls

- **WHEN** the service responds but a client still stalls
- **THEN** record the failing client stage without disclosing protected values or claiming integration readiness
