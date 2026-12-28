## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Private photo report replacement

When a separate dist directory exists the photo validator SHALL publish a complete private summary or report a publication error.

#### Scenario: Existing report

- **WHEN** a regular report already exists
- **THEN** publish a fresh file without modifying other links to the old file or retaining public permissions on POSIX

#### Scenario: Nonregular destination

- **WHEN** the destination is a symbolic link or directory
- **THEN** leave it and its target untouched and return a nonzero status with a concise diagnostic
