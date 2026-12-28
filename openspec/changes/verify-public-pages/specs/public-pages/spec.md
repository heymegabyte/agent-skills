## Purpose

Use a single public route inventory for HTTP and browser checks so missing pages, broken assets and script errors surface across the entire site.

## ADDED Requirements

### Requirement: Shared public page inventory

The status and browser checks SHALL require the same explicit origin and inventory. They SHALL validate all entries before starting, check each distinct public page and report a nonzero exit on failure.

#### Scenario: An incomplete inventory is supplied

- **WHEN** the origin is missing or a list is empty or invalid
- **THEN** the command exits with a configuration error before sending requests

#### Scenario: A post beyond the old sample fails

- **WHEN** a planned page returns a redirect or an error
- **THEN** the status check fails and identifies the affected path

#### Scenario: A page loads with a missing asset

- **WHEN** Chromium observes a failed resource or a script error
- **THEN** the browser check fails and releases the contexts it created
