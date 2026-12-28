## Purpose

Help an operator verify which service, caller and permission an operational request needs before changing a route or issuing a credential.

## ADDED Requirements

### Requirement: Verify the consumer before routing
Operators SHALL validate the intended caller, target and capability before removing a working route or distributing a credential.

#### Scenario: Upstream OAuth rejects an authenticated portal
- **WHEN** an upstream returns invalid_client during portal authorization
- **THEN** retain the working scoped client and check the portal metadata and event log before considering registration changes

#### Scenario: Scheduled job only sends pings
- **WHEN** a job has no management API dependency
- **THEN** provision only its verified check URL and keep management keys out of its runtime
