## Purpose

Ensure each published font covers the intended languages within its size budget and matches the asset requested by CSS and preload links.

## ADDED Requirements

### Requirement: Verify each published face

The font guide SHALL reject missing required characters, mismatched coverage evidence and oversize builds. A critical preload SHALL point to the same immutable URL as its CSS declaration.

#### Scenario: Localized copy exceeds ASCII

- **WHEN** a subset lacks an accent required by the text
- **THEN** the release check rejects the artifact

#### Scenario: A font changes

- **WHEN** the output bytes change under the same source face
- **THEN** the asset path changes and the new CSS and preload agree

#### Scenario: The release lacks an object

- **WHEN** storage cannot return the expected file
- **THEN** the delivery example returns an uncached error
