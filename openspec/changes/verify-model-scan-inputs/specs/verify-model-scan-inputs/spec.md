## Purpose

Prevent incomplete model retirement scans from being interpreted as a successful documentation audit.

## ADDED Requirements

### Requirement: Complete model scans

The scanner SHALL distinguish empty results from missing inputs and failed processing.

#### Scenario: Failed search

- **WHEN** a search or filter fails
- **THEN** the gate exits 2 without reporting a clean scan

#### Scenario: Partial catalog

- **WHEN** only a README exists and its text is current
- **THEN** the gate exits 0 and reports no hits

#### Scenario: Historical filename

- **WHEN** a document name includes an exemption word and its content recommends a deprecated identifier
- **THEN** the scanner reports that recommendation with its file and line
