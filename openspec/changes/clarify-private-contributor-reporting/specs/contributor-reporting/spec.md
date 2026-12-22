## Purpose

Help contributors choose a private reporting path before submitting sensitive information.

## ADDED Requirements

### Requirement: Private reporting

The repository SHALL describe private security reporting for both instruction content and executable components.

#### Scenario: Installed package

- **WHEN** a contributor inspects either package file selection
- **THEN** the selection includes the security policy and license

#### Scenario: Public contribution

- **WHEN** a contributor opens an issue or pull request template
- **THEN** the template provides a private security route and redaction guidance before requesting details

### Requirement: Reproducible contributions

Public templates SHALL support multiple clients, current skill discovery and observable validation results.

#### Scenario: New skill

- **WHEN** a contributor proposes a skill
- **THEN** the template requests a positive prompt, a near miss and a success criterion without imposing a fixed category range

#### Scenario: Package discovery

- **WHEN** contributors compare npm and JSR metadata
- **THEN** descriptions match and npm search terms reflect React and Vite
