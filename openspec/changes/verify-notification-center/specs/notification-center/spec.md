## Purpose

Keep unread totals and delivery preferences accurate across pages, overlapping refreshes and alerts that arrive during a read operation.

## ADDED Requirements

### Requirement: Preserve accurate inbox state

The guide SHALL deduplicate scoped events, derive unread totals across pages, preserve arrivals after a read cutoff and suppress obsolete refreshes.

#### Scenario: Another alert arrives

- **WHEN** a user marks the previously displayed inbox as read after a new alert arrives
- **THEN** the newer alert remains unread

#### Scenario: Delivery preferences change

- **WHEN** the user disables a channel for a category
- **THEN** delivery for that category excludes the disabled channel
