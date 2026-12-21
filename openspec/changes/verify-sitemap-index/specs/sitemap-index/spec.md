## Purpose

Keep partitioned sitemaps within protocol limits and verify that deployed child files cover the expected pages exactly once.

## ADDED Requirements

### Requirement: Publish and inspect partitioned sitemaps

The release recipe SHALL split by entry count and UTF-8 size. Both validators SHALL reconcile local index children and the deployed inventory check SHALL inspect same-origin child responses.

#### Scenario: Reject incorrect evidence

- **WHEN** a declared child is missing, duplicates a canonical path or points at another origin
- **THEN** the check fails without counting a child document as a page.
