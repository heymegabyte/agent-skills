## Purpose

Keep reusable lessons discoverable and retrospective reminders accurate.

## ADDED Requirements

### Requirement: Check retrospective age

The reminder SHALL consider the newest valid completion time outside code fences and return a nonblocking diagnostic for stale or unverifiable evidence.

#### Scenario: Historical template before a new record

- **WHEN** examples and invalid markers precede a genuine entry
- **THEN** the genuine entry determines recency regardless of ordering

#### Scenario: Missing or invalid evidence

- **WHEN** a ledger is unreadable, oversized or has no usable marker
- **THEN** the reminder discloses uncertainty without printing ledger data

### Requirement: Preserve usable routing instructions

The authoring guidance SHALL identify the owning source and client scope, preserve history and provide a complete starter without implicit grants.

#### Scenario: Portable starter

- **WHEN** a contributor copies the example to its named directory
- **THEN** its metadata describes the trigger and the body covers success, missing input and verification
