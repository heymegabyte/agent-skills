## Purpose

Keep exact requests available for review while excluding credentials from generated briefs, proposals and error messages.

## ADDED Requirements

### Requirement: Separate exact input from public diagnostics

The hydrator SHALL preserve the exact request for review binding while filtering supported credentials from rendered briefs and proposals.

#### Scenario: Sensitive Markdown

- **WHEN** a reviewed prompt contains credentials and an embedded Markdown fence
- **THEN** the proposal renders the screened text in a longer literal fence

#### Scenario: Invalid input

- **WHEN** a supplied JSON configuration is malformed or a source URL carries authentication material
- **THEN** hydration rejects the input without reproducing the sensitive material in diagnostics
