## Purpose

Give each tenant a reliable upload receipt tied to verified private storage and prevent retries from replacing or reviving retired objects.

## ADDED Requirements

### Requirement: Confirm private storage before reporting upload success

The guide SHALL scope reservations by tenant and upload ID, require matching stored bytes before completion and preserve the original receipt across retries.

#### Scenario: Retry after a lost response

- **WHEN** storage retained the first write but the client received no confirmation
- **THEN** a retry with identical bytes can finish and a conflicting payload cannot overwrite the recorded object

#### Scenario: An upload has been retired

- **WHEN** a delayed writer attempts to commit a retired upload
- **THEN** its metadata remains retired and unavailable for listing
