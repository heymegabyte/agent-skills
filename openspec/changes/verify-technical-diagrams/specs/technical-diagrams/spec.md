## Purpose

Publish accessible technical diagrams with meaningful text equivalents and a repeatable path from Mermaid source to SVG.

## ADDED Requirements

### Requirement: Reproduce technical diagrams

The guide SHALL supply a portable text view, labeled Mermaid sources with descriptions and a reproducible SVG export procedure.

#### Scenario: Prepare a complete set

- **WHEN** a reader extracts the examples from the guide
- **THEN** the flow, sequence and relationship views have distinct filenames and meaningful text equivalents.

#### Scenario: Detect incomplete documentation

- **WHEN** a diagram is missing or lacks a description
- **THEN** extraction fails before writing files.
