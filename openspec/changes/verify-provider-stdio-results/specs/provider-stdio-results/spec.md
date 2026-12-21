## Purpose

Confirm issue and page operations against their intended targets and distinguish local activity from verified remote changes.

## ADDED Requirements

### Requirement: Confirm issue and page operations

The adapter SHALL distinguish provider failures, incomplete evidence, local receipts and explicit remote operations.

#### Scenario: Provider failed

- **WHEN** the HTTP response fails or returned data contradicts the request
- **THEN** return a tool error without reproducing the response body

#### Scenario: Issue update

- **WHEN** requesting a status change
- **THEN** compare both the issue identifier and confirmed status

#### Scenario: Local knowledge base

- **WHEN** a user searches a directory containing Markdown and JSON pages
- **THEN** each result can be retrieved and duplicate creates preserve existing data

#### Scenario: Remote page

- **WHEN** the caller explicitly selects Notion and provides a parent page
- **THEN** create under that parent and verify the returned page before claiming success

#### Scenario: Local telemetry

- **WHEN** previewing a check-in or recording an event
- **THEN** report local scope and omit unobserved release and environment values
