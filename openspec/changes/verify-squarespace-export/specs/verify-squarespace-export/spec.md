## Purpose

Publish a Squarespace archive only after bounded pagination and exact blog route verification.

## ADDED Requirements

### Requirement: Publish a Squarespace archive only after bounded pagination and exact blog route verification.

The implementation SHALL publish a Squarespace archive only after bounded pagination and exact blog route verification.

#### Scenario: an equally sized sitemap names a different post

- **WHEN** an equally sized sitemap names a different post
- **THEN** exit unsuccessfully and preserve the existing archive.
