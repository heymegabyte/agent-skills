## Purpose

Verify the onboarding skill through actual metadata and procedure text.

## ADDED Requirements

### Requirement: Scope discovery checks to frontmatter

The verifier SHALL accept the current onboarding description while rejecting missing metadata.

#### Scenario: Decoy text

- **WHEN** the description appears only in a body example
- **THEN** verification fails.
